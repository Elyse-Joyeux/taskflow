import { io, type Socket } from "socket.io-client";
import { getToken } from "./api";

let socket: Socket | null = null;

export function getSocket() {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000", {
      autoConnect: false,
      auth: (callback) => callback({ token: getToken() }),
    });
    // The server drops live connections when sessions are revoked, for example
    // after a password change. Try once more with the current token: a fresh
    // token reconnects, a revoked one is refused at the handshake.
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect" && getToken()) setTimeout(() => socket?.connect(), 1000);
    });
  }
  if (!socket.connected) socket.connect();
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket = null;
}
