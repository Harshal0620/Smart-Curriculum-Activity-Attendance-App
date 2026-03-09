import { Router } from "express";
import { getStudentDashboard, getTeacherDashboard } from "../controllers/dashboardController.js";
import { authenticate } from "../middleware/auth.js";
import { authorizeRoles } from "../middleware/role.js";

const router = Router();

router.use(authenticate);
router.get("/teacher", authorizeRoles("teacher"), getTeacherDashboard);
router.get("/student", authorizeRoles("student"), getStudentDashboard);

export default router;
