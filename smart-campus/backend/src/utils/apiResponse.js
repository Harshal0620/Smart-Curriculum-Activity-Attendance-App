export const ok = (res, { message = "Success", data = null, status = 200 } = {}) => {
  return res.status(status).json({
    success: true,
    message,
    data
  });
};

export const fail = (res, { message = "Request failed", errors = null, status = 400 } = {}) => {
  return res.status(status).json({
    success: false,
    message,
    errors
  });
};
