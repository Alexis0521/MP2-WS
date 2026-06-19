import { Server, Socket } from "socket.io";

export const registerWebRTCEvents = (
  io: Server,
  socket: Socket
) => {

  socket.on(
  "offer",
  ({ targetSocketId, offer }) => {

    socket.to(targetSocketId).emit(
      "offer",
      {
        offer,
        senderSocketId: socket.id,
      }
    );

  }
);

  socket.on(
  "answer",
  ({ targetSocketId, answer }) => {

    socket.to(targetSocketId).emit(
      "answer",
      {
        answer,
        senderSocketId: socket.id,
      }
    );

  }
);

  socket.on(
  "ice-candidate",
  ({ targetSocketId, candidate }) => {

    socket.to(targetSocketId).emit(
      "ice-candidate",
      {
        candidate,
        senderSocketId: socket.id,
      }
    );

  }
);

};