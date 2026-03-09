import { Router } from "express";
import { enrollInCourse } from "../controllers/enrollmentController.js";
import { authenticate } from "../middleware/auth.js";
import { authorizeRoles } from "../middleware/role.js";

const router = Router();

router.use(authenticate);
router.post("/:courseId", authorizeRoles("student"), enrollInCourse);

export default router;
