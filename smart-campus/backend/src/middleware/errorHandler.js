import { AppError } from "../utils/AppError.js";
import { fail } from "../utils/apiResponse.js";

export const notFoundHandler = (_req, res) => {
  return fail(res, { status: 404, message: "Route not found" });
};

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return fail(res, {
      status: err.statusCode,
      message: err.message,
      errors: err.details
    });
  }

  if (err?.type === "entity.parse.failed") {
    return fail(res, {
      status: 400,
      message: "Invalid JSON payload"
    });
  }

  if (String(err?.message || "").startsWith("CORS blocked for origin:")) {
    return fail(res, {
      status: 403,
      message: err.message
    });
  }

  console.error(err);
  return fail(res, {
    status: 500,
    message: "Internal server error"
  });
};
