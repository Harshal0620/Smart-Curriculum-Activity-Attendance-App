import { Router } from "express";
import {
  createActivity,
  listActivitiesByCourse,
  listActivitySubmissions,
  listStudentActivities,
  scoreSubmission,
  submitActivity
} from "../controllers/activityController.js";
import { authenticate } from "../middleware/auth.js";
import { authorizeRoles } from "../middleware/role.js";

const router = Router();

router.use(authenticate);

router.post("/", authorizeRoles("teacher"), createActivity);
router.get("/course/:courseId", listActivitiesByCourse);
router.get("/enrolled/me", authorizeRoles("student"), listStudentActivities);
router.post("/:activityId/submit", authorizeRoles("student"), submitActivity);
router.get("/:activityId/submissions", authorizeRoles("teacher"), listActivitySubmissions);
router.patch("/submissions/:submissionId/score", authorizeRoles("teacher"), scoreSubmission);

export default router;
