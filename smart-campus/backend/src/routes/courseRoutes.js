import { Router } from "express";
import {
  createCourse,
  getCourseStudents,
  listCourses,
  listEnrolledCoursesForStudent
} from "../controllers/courseController.js";
import { authenticate } from "../middleware/auth.js";
import { authorizeRoles } from "../middleware/role.js";

const router = Router();

router.use(authenticate);

router.get("/", listCourses);
router.get("/enrolled/me", authorizeRoles("student"), listEnrolledCoursesForStudent);
router.post("/", authorizeRoles("teacher"), createCourse);
router.get("/:courseId/students", getCourseStudents);

export default router;
