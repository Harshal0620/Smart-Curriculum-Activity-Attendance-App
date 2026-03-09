import { DashboardModel } from "../models/DashboardModel.js";
import { ok } from "../utils/apiResponse.js";

export const getTeacherDashboard = async (req, res, next) => {
  try {
    const stats = await DashboardModel.getTeacherStats(req.user.id);
    return ok(res, { data: stats });
  } catch (error) {
    return next(error);
  }
};

export const getStudentDashboard = async (req, res, next) => {
  try {
    const stats = await DashboardModel.getStudentStats(req.user.id);
    return ok(res, { data: stats });
  } catch (error) {
    return next(error);
  }
};
