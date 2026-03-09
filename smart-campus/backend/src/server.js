import http from "http";
import dotenv from "dotenv";
import app from "./app.js";
import { testConnection } from "./config/db.js";
import { AttendanceModel } from "./models/AttendanceModel.js";
import { emitEvent, initSocket } from "./sockets/index.js";

dotenv.config();

const PORT = Number(process.env.PORT || 5000);

const server = http.createServer(app);
initSocket(server);

const expireAttendanceSessionsJob = async () => {
  try {
    const expired = await AttendanceModel.expireOverdueSessions();

    if (expired.length > 0) {
      const sessionIds = expired.map((row) => row.id);

      emitEvent({
        event: "attendance:session_expired",
        payload: {
          sessionIds,
          reason: "timeout"
        }
      });

      const touchedTeachers = [...new Set(expired.map((row) => Number(row.teacher_id)))];
      touchedTeachers.forEach((teacherId) => {
        emitEvent({
          event: "dashboard:stats_updated",
          payload: { scope: "teacher", teacherId }
        });
      });
    }
  } catch (error) {
    console.error("Failed to expire sessions:", error.message);
  }
};

const startServer = async () => {
  try {
    await testConnection();
    console.log("Database connection established.");

    server.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });

    // Periodic session expiry so students cannot submit to stale QR sessions.
    setInterval(expireAttendanceSessionsJob, 15_000);
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
