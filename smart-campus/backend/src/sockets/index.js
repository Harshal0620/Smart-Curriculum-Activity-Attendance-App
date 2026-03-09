import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let io = null;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"]
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      return next();
    } catch (_error) {
      return next(new Error("Unauthorized socket"));
    }
  });

  io.on("connection", (socket) => {
    if (socket.user) {
      socket.join(`role:${socket.user.role}`);
      socket.join(`user:${socket.user.id}`);
    }

    socket.on("room:join_course", (courseId) => {
      if (courseId) {
        socket.join(`course:${courseId}`);
      }
    });

    socket.on("room:leave_course", (courseId) => {
      if (courseId) {
        socket.leave(`course:${courseId}`);
      }
    });

    socket.on("disconnect", () => {
      // Connection lifecycle event is intentionally silent.
    });
  });

  return io;
};

export const getIO = () => io;

export const emitEvent = ({ event, payload, room = null }) => {
  if (!io) {
    return;
  }

  if (room) {
    io.to(room).emit(event, payload);
    return;
  }

  io.emit(event, payload);
};
