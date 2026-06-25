import { Server, Socket } from "socket.io";

export const registerWebRTCEvents = (
  _io: Server,
  socket: Socket
) => {

  socket.on(
    "signal",
    (to: string, from: string, data: unknown) => {
      console.log(`[signal] ${from} -> ${to}`);
      socket.to(to).emit("signal", to, from, data);
    }
  );

};
