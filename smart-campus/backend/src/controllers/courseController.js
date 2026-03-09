import { CourseModel } from "../models/CourseModel.js";
import { ok, fail } from "../utils/apiResponse.js";
import { requireFields } from "../utils/validate.js";
import { emitEvent } from "../sockets/index.js";

export const createCourse = async (req, res, next) => {
  try {
    const { courseName, courseCode, description } = req.body;

    const required = requireFields(req.body, ["courseName", "courseCode", "description"]);
    if (!required.valid) {
      return fail(res, {
        status: 422,
        message: "Missing required fields",
        errors: required.missing
      });
    }

    const normalizedCode = courseCode.toUpperCase().trim();
    const existing = await CourseModel.findByCode(normalizedCode);
    if (existing) {
      return fail(res, {
        status: 409,
        message: "Course code already exists"
      });
    }

    const course = await CourseModel.create({
      teacherId: req.user.id,
      courseName: courseName.trim(),
      courseCode: normalizedCode,
      description: description.trim()
    });

    emitEvent({
      event: "dashboard:stats_updated",
      payload: { scope: "teacher", teacherId: req.user.id }
    });

    return ok(res, {
      status: 201,
      message: "Course created",
      data: course
    });
  } catch (error) {
    return next(error);
  }
};

export const listCourses = async (req, res, next) => {
  try {
    let courses = [];

    if (req.user.role === "teacher") {
      courses = await CourseModel.listByTeacher(req.user.id);
    } else {
      courses = await CourseModel.listAll();
    }

    return ok(res, { data: courses });
  } catch (error) {
    return next(error);
  }
};

export const listEnrolledCoursesForStudent = async (req, res, next) => {
  try {
    const courses = await CourseModel.listByStudent(req.user.id);
    return ok(res, { data: courses });
  } catch (error) {
    return next(error);
  }
};

export const getCourseStudents = async (req, res, next) => {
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
      return fail(res, { status: 403, message: "You can only view your own course students" });
    }

    const students = await CourseModel.listStudents(courseId);
    return ok(res, { data: students });
  } catch (error) {
    return next(error);
  }
};
