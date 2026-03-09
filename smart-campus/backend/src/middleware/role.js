import { fail } from "../utils/apiResponse.js";

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return fail(res, { status: 401, message: "Authentication required" });
    }

    if (!roles.includes(req.user.role)) {
      return fail(res, { status: 403, message: "Forbidden: insufficient privileges" });
    }

    return next();
  };
};
