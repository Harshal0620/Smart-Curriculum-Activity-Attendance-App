import { io } from "socket.io-client";

let socket = null;

export const connectSocket = (token) => {
  const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

  if (socket) {
    socket.disconnect();
  }

  socket = io(socketUrl, {
    auth: {
      token
    },
    transports: ["websocket", "polling"]
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
