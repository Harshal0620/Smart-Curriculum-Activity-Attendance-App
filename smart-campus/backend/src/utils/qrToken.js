import crypto from "crypto";

export const generateSessionToken = () => {
  return crypto.randomBytes(24).toString("hex");
};

export const buildQrPayload = ({ sessionToken, courseId }) => {
  return JSON.stringify({
    sessionToken,
    courseId,
    issuedAt: new Date().toISOString()
  });
};
