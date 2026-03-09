import { CourseModel } from "../models/CourseModel.js";
import { EnrollmentModel } from "../models/EnrollmentModel.js";
import { ok, fail } from "../utils/apiResponse.js";
import { emitEvent } from "../sockets/index.js";

export const enrollInCourse = async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return fail(res, { status: 422, message: "Invalid course id" });
    }

    const course = await CourseModel.findById(courseId);
    if (!course) {
      return fail(res, { status: 404, message: "Course not found" });
    }

    const existing = await EnrollmentModel.findOne(courseId, req.user.id);
    if (existing) {
      return fail(res, { status: 409, message: "Already enrolled in this course" });
    }

    const enrollment = await EnrollmentModel.create({
      courseId,
      studentId: req.user.id
    });

    emitEvent({
      event: "enrollment:created",
      payload: {
        courseId,
        studentId: req.user.id,
        enrollment
      },
      room: `course:${courseId}`
    });

    emitEvent({
      event: "enrollment:created",
      payload: {
        courseId,
        studentId: req.user.id,
        enrollment
      },
      room: `role:teacher`
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: Number(course.teacher_id) }
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "student", studentId: req.user.id }
    });

    return ok(res, {
      status: 201,
      message: "Enrollment successful",
      data: enrollment
    });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return fail(res, { status: 409, message: "Already enrolled in this course" });
    }

    return next(error);
  }
};
