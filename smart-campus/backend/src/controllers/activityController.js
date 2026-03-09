import { ActivityModel } from "../models/ActivityModel.js";
import { CourseModel } from "../models/CourseModel.js";
import { EnrollmentModel } from "../models/EnrollmentModel.js";
import { ok, fail } from "../utils/apiResponse.js";
import { requireFields } from "../utils/validate.js";
import { emitEvent } from "../sockets/index.js";

export const createActivity = async (req, res, next) => {
  try {
    const { courseId, title, description, dueDate, maxMarks } = req.body;

    const required = requireFields(req.body, ["courseId", "title", "description", "dueDate", "maxMarks"]);
    if (!required.valid) {
      return fail(res, {
        status: 422,
        message: "Missing required fields",
        errors: required.missing
      });
    }

    const parsedCourseId = Number(courseId);
    const parsedMaxMarks = Number(maxMarks);

    if (!Number.isInteger(parsedCourseId) || parsedCourseId <= 0) {
      return fail(res, { status: 422, message: "Invalid course id" });
    }

    if (!Number.isFinite(parsedMaxMarks) || parsedMaxMarks <= 0) {
      return fail(res, { status: 422, message: "maxMarks must be greater than 0" });
    }

    const parsedDueDate = new Date(dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
      return fail(res, { status: 422, message: "Invalid dueDate" });
    }

    const course = await CourseModel.findById(parsedCourseId);
    if (!course) {
      return fail(res, { status: 404, message: "Course not found" });
    }

    if (Number(course.teacher_id) !== req.user.id) {
      return fail(res, { status: 403, message: "You can only create activities for your own course" });
    }

    const activity = await ActivityModel.create({
      courseId: parsedCourseId,
      teacherId: req.user.id,
      title: title.trim(),
      description: description.trim(),
      dueDate: parsedDueDate,
      maxMarks: parsedMaxMarks
    });

    emitEvent({
      event: "activity:created",
      payload: activity
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: req.user.id }
    });

    return ok(res, {
      status: 201,
      message: "Activity created",
      data: activity
    });
  } catch (error) {
    return next(error);
  }
};

export const listActivitiesByCourse = async (req, res, next) => {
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

    const activities = await ActivityModel.listByCourse(courseId);
    return ok(res, { data: activities });
  } catch (error) {
    return next(error);
  }
};

export const listStudentActivities = async (req, res, next) => {
  try {
    const activities = await ActivityModel.listByStudent(req.user.id);
    return ok(res, { data: activities });
  } catch (error) {
    return next(error);
  }
};

export const submitActivity = async (req, res, next) => {
  try {
    const activityId = Number(req.params.activityId);
    const { content } = req.body;

    if (!Number.isInteger(activityId) || activityId <= 0) {
      return fail(res, { status: 422, message: "Invalid activity id" });
    }

    const required = requireFields(req.body, ["content"]);
    if (!required.valid) {
      return fail(res, { status: 422, message: "Submission content is required" });
    }

    const activity = await ActivityModel.findById(activityId);
    if (!activity) {
      return fail(res, { status: 404, message: "Activity not found" });
    }

    const enrollment = await EnrollmentModel.findOne(Number(activity.course_id), req.user.id);
    if (!enrollment) {
      return fail(res, { status: 403, message: "You are not enrolled in this course" });
    }

    if (new Date(activity.due_date).getTime() < Date.now()) {
      return fail(res, { status: 400, message: "Submission deadline has passed" });
    }

    const alreadySubmitted = await ActivityModel.hasSubmission(activityId, req.user.id);
    if (alreadySubmitted) {
      return fail(res, { status: 409, message: "You already submitted this activity" });
    }

    const submission = await ActivityModel.createSubmission({
      activityId,
      studentId: req.user.id,
      content: content.trim()
    });

    emitEvent({
      event: "submission:created",
      payload: submission
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "student", studentId: req.user.id }
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: Number(activity.teacher_id) }
    });

    return ok(res, {
      status: 201,
      message: "Activity submitted",
      data: submission
    });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return fail(res, { status: 409, message: "You already submitted this activity" });
    }

    return next(error);
  }
};

export const listActivitySubmissions = async (req, res, next) => {
  try {
    const activityId = Number(req.params.activityId);
    if (!Number.isInteger(activityId) || activityId <= 0) {
      return fail(res, { status: 422, message: "Invalid activity id" });
    }

    const activity = await ActivityModel.findById(activityId);
    if (!activity) {
      return fail(res, { status: 404, message: "Activity not found" });
    }

    if (Number(activity.teacher_id) !== req.user.id) {
      return fail(res, { status: 403, message: "You can only view submissions for your activities" });
    }

    const submissions = await ActivityModel.listSubmissions(activityId);
    return ok(res, { data: submissions });
  } catch (error) {
    return next(error);
  }
};

export const scoreSubmission = async (req, res, next) => {
  try {
    const submissionId = Number(req.params.submissionId);
    const { score, feedback = "" } = req.body;

    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      return fail(res, { status: 422, message: "Invalid submission id" });
    }

    if (typeof score !== "number" || score < 0) {
      return fail(res, { status: 422, message: "score must be a non-negative number" });
    }

    const submission = await ActivityModel.getSubmissionById(submissionId);
    if (!submission) {
      return fail(res, { status: 404, message: "Submission not found" });
    }

    const activity = await ActivityModel.findById(Number(submission.activity_id));
    if (!activity) {
      return fail(res, { status: 404, message: "Activity not found" });
    }

    if (Number(activity.teacher_id) !== req.user.id) {
      return fail(res, { status: 403, message: "You can only score your activity submissions" });
    }

    if (score > Number(activity.max_marks)) {
      return fail(res, {
        status: 422,
        message: `Score cannot exceed maximum marks (${activity.max_marks})`
      });
    }

    const updated = await ActivityModel.updateScore({
      submissionId,
      score,
      feedback: String(feedback)
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: req.user.id }
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "student", studentId: Number(submission.student_id) }
    });

    return ok(res, {
      message: "Submission scored",
      data: updated
    });
  } catch (error) {
    return next(error);
  }
};
