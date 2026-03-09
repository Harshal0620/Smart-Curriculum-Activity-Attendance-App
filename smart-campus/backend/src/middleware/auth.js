import jwt from "jsonwebtoken";
import { fail } from "../utils/apiResponse.js";

export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return fail(res, { status: 401, message: "Missing authentication token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      role: decoded.role,
      email: decoded.email
    };
    return next();
  } catch (_error) {
    return fail(res, { status: 401, message: "Invalid or expired token" });
  }
};
