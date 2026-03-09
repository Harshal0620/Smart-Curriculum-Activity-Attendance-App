import { Router } from "express";
import {
  createAttendanceSession,
  deleteAttendanceSession,
  getCourseAttendanceRecords,
  getStudentAttendanceHistory,
  listActiveSessionsForStudent,
  listAttendanceSessionsByCourse,
  markAttendanceManually,
  scanAndMarkAttendance
} from "../controllers/attendanceController.js";
import { authenticate } from "../middleware/auth.js";
import { authorizeRoles } from "../middleware/role.js";

const router = Router();

router.use(authenticate);

router.post("/sessions", authorizeRoles("teacher"), createAttendanceSession);
router.get("/sessions/course/:courseId", listAttendanceSessionsByCourse);
router.delete("/sessions/:sessionId", authorizeRoles("teacher"), deleteAttendanceSession);
router.post("/scan", authorizeRoles("student"), scanAndMarkAttendance);
router.post("/manual/:sessionId", authorizeRoles("teacher"), markAttendanceManually);
router.get("/history/me", authorizeRoles("student"), getStudentAttendanceHistory);
router.get("/records/course/:courseId", authorizeRoles("teacher"), getCourseAttendanceRecords);
router.get("/sessions/active/me", authorizeRoles("student"), listActiveSessionsForStudent);

export default router;
