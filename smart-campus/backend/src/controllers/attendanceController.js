import QRCode from "qrcode";
import { AttendanceModel } from "../models/AttendanceModel.js";
import { CourseModel } from "../models/CourseModel.js";
import { EnrollmentModel } from "../models/EnrollmentModel.js";
import { ok, fail } from "../utils/apiResponse.js";
import { requireFields } from "../utils/validate.js";
import { buildQrPayload, generateSessionToken } from "../utils/qrToken.js";
import { emitEvent } from "../sockets/index.js";

const parseSessionToken = (rawValue) => {
  if (!rawValue) {
    return null;
  }

  try {
    const payload = JSON.parse(rawValue);
    return payload.sessionToken || null;
  } catch (_error) {
    return String(rawValue);
  }
};

export const createAttendanceSession = async (req, res, next) => {
  try {
    const { courseId, durationMinutes } = req.body;

    const required = requireFields(req.body, ["courseId", "durationMinutes"]);
    if (!required.valid) {
      return fail(res, {
        status: 422,
        message: "Missing required fields",
        errors: required.missing
      });
    }

    const parsedCourseId = Number(courseId);
    const parsedDuration = Number(durationMinutes);

    if (!Number.isInteger(parsedCourseId) || parsedCourseId <= 0) {
      return fail(res, { status: 422, message: "Invalid course id" });
    }

    if (!Number.isInteger(parsedDuration) || parsedDuration < 1 || parsedDuration > 240) {
      return fail(res, { status: 422, message: "Duration must be between 1 and 240 minutes" });
    }

    const course = await CourseModel.findById(parsedCourseId);
    if (!course) {
      return fail(res, { status: 404, message: "Course not found" });
    }

    if (Number(course.teacher_id) !== req.user.id) {
      return fail(res, { status: 403, message: "You can only create sessions for your own courses" });
    }

    const sessionToken = generateSessionToken();
    const qrPayload = buildQrPayload({ sessionToken, courseId: parsedCourseId });

    const session = await AttendanceModel.createSession({
      courseId: parsedCourseId,
      teacherId: req.user.id,
      sessionToken,
      qrPayload,
      durationMinutes: parsedDuration
    });

    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 320
    });

    const responsePayload = {
      ...session,
      qrCodeDataUrl,
      qrPayload
    };

    emitEvent({
      event: "attendance:session_created",
      payload: responsePayload
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: req.user.id }
    });

    return ok(res, {
      status: 201,
      message: "Attendance session created",
      data: responsePayload
    });
  } catch (error) {
    return next(error);
  }
};

export const listAttendanceSessionsByCourse = async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return fail(res, { status: 422, message: "Invalid course id" });
    }

    const course = await CourseModel.findById(courseId);
    if (!course) {
      return fail(res, { status: 404, message: "Course not found" });
    }

    if (req.user.role === "teacher" && Number(course.teacher_id) !== req.user.id) {
      return fail(res, { status: 403, message: "Forbidden" });
    }

    if (req.user.role === "student") {
      const enrollment = await EnrollmentModel.findOne(courseId, req.user.id);
      if (!enrollment) {
        return fail(res, { status: 403, message: "You are not enrolled in this course" });
      }
    }

    const sessions = await AttendanceModel.listSessionsByCourse(courseId);
    return ok(res, { data: sessions });
  } catch (error) {
    return next(error);
  }
};

export const listActiveSessionsForStudent = async (req, res, next) => {
  try {
    const sessions = await AttendanceModel.listActiveSessionsForStudent(req.user.id);
    return ok(res, { data: sessions });
  } catch (error) {
    return next(error);
  }
};

export const deleteAttendanceSession = async (req, res, next) => {
  try {
    const sessionId = Number(req.params.sessionId);

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return fail(res, { status: 422, message: "Invalid session id" });
    }

    const removed = await AttendanceModel.deleteSession(sessionId, req.user.id);
    if (!removed) {
      return fail(res, { status: 404, message: "Session not found or already deleted" });
    }

    emitEvent({
      event: "attendance:session_expired",
      payload: { sessionId, reason: "deleted" }
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: req.user.id }
    });

    return ok(res, { message: "Session deleted" });
  } catch (error) {
    return next(error);
  }
};

export const scanAndMarkAttendance = async (req, res, next) => {
  try {
    const { qrData } = req.body;

    const required = requireFields(req.body, ["qrData"]);
    if (!required.valid) {
      return fail(res, { status: 422, message: "Missing qrData" });
    }

    const sessionToken = parseSessionToken(qrData);
    if (!sessionToken) {
      return fail(res, { status: 422, message: "Invalid QR payload" });
    }

    const session = await AttendanceModel.findSessionByToken(sessionToken);
    if (!session) {
      return fail(res, { status: 404, message: "Attendance session not found" });
    }

    if (session.status !== "active") {
      return fail(res, { status: 400, message: "Session is not active" });
    }

    if (new Date(session.expires_at).getTime() <= Date.now()) {
      await AttendanceModel.expireOverdueSessions();
      emitEvent({
        event: "attendance:session_expired",
        payload: { sessionId: session.id, reason: "timeout" }
      });
      return fail(res, { status: 400, message: "Session has expired" });
    }

    const enrollment = await EnrollmentModel.findOne(session.course_id, req.user.id);
    if (!enrollment) {
      return fail(res, { status: 403, message: "You are not enrolled in this course" });
    }

    const alreadyMarked = await AttendanceModel.hasAttendance(session.id, req.user.id);
    if (alreadyMarked) {
      return fail(res, { status: 409, message: "Attendance already marked for this session" });
    }

    const attendance = await AttendanceModel.markAttendance({
      sessionId: session.id,
      courseId: session.course_id,
      studentId: req.user.id,
      markedBy: "qr"
    });

    emitEvent({
      event: "attendance:marked",
      payload: attendance
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "student", studentId: req.user.id }
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: Number(session.teacher_id) }
    });

    return ok(res, {
      status: 201,
      message: "Attendance marked",
      data: attendance
    });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return fail(res, { status: 409, message: "Attendance already marked for this session" });
    }

    return next(error);
  }
};

export const markAttendanceManually = async (req, res, next) => {
  try {
    const sessionId = Number(req.params.sessionId);
    const studentId = Number(req.body.studentId);

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return fail(res, { status: 422, message: "Invalid session id" });
    }

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return fail(res, { status: 422, message: "Invalid student id" });
    }

    const session = await AttendanceModel.findSessionById(sessionId);
    if (!session) {
      return fail(res, { status: 404, message: "Session not found" });
    }

    if (Number(session.teacher_id) !== req.user.id) {
      return fail(res, { status: 403, message: "You can only mark attendance for your own session" });
    }

    const enrollment = await EnrollmentModel.findOne(Number(session.course_id), studentId);
    if (!enrollment) {
      return fail(res, { status: 422, message: "Student is not enrolled in this course" });
    }

    const alreadyMarked = await AttendanceModel.hasAttendance(sessionId, studentId);
    if (alreadyMarked) {
      return fail(res, { status: 409, message: "Attendance already marked for this session" });
    }

    const attendance = await AttendanceModel.markAttendance({
      sessionId,
      courseId: Number(session.course_id),
      studentId,
      markedBy: "manual"
    });

    emitEvent({
      event: "attendance:marked",
      payload: attendance
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: req.user.id }
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "student", studentId }
    });

    return ok(res, {
      status: 201,
      message: "Attendance marked manually",
      data: attendance
    });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return fail(res, { status: 409, message: "Attendance already marked for this session" });
    }

    return next(error);
  }
};

export const getStudentAttendanceHistory = async (req, res, next) => {
  try {
    const history = await AttendanceModel.getStudentHistory(req.user.id);

    const totalSessions = await AttendanceModel.countTotalSessionsForStudent(req.user.id);
    const attendedSessions = await AttendanceModel.countAttendedSessionsForStudent(req.user.id);
    const attendancePercentage =
      totalSessions === 0 ? 0 : Number(((attendedSessions / totalSessions) * 100).toFixed(2));

    return ok(res, {
      data: {
        history,
        summary: {
          totalSessions,
          attendedSessions,
          attendancePercentage
        }
      }
    });
  } catch (error) {
    return next(error);
  }
};

export const getCourseAttendanceRecords = async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return fail(res, { status: 422, message: "Invalid course id" });
    }

    const course = await CourseModel.findById(courseId);
    if (!course) {
      return fail(res, { status: 404, message: "Course not found" });
    }

    if (Number(course.teacher_id) !== req.user.id) {
      return fail(res, { status: 403, message: "You can only view records for your own course" });
    }

    const records = await AttendanceModel.getCourseAttendanceRecords(courseId);
    return ok(res, { data: records });
  } catch (error) {
    return next(error);
  }
};
