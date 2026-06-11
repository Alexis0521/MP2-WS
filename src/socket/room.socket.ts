import { Server, Socket } from "socket.io";

export const registerRoomEvents = (
  io: Server,
  socket: Socket
) => {

  socket.on("join-room", (roomId: string) => {
    socket.join(roomId);

    console.log(
      `Socket ${socket.id} joined room ${roomId}`
    );

    socket.emit("joined-room", {
      roomId,
      socketId: socket.id,
    });
  });

  socket.on("leave-room", (roomId: string) => {
    socket.leave(roomId);

    console.log(
      `Socket ${socket.id} left room ${roomId}`
    );
  });
};