import { Server, Socket } from "socket.io";
import { RoomParticipant } from "../types/participant.types";

const roomParticipants = new Map<
  string,
  {
    socketId: string;
    uid: string;
    displayName: string;
  }[]
>();

export const registerRoomEvents = (
  io: Server,
  socket: Socket
) => {

  socket.on(
    "join-room",
    (participant: RoomParticipant) => {

      const existingParticipants = roomParticipants.get( participant.roomId) || [];

      socket.join(participant.roomId);

      socket.emit( "existing-users", existingParticipants);

      existingParticipants.push({ socketId: socket.id, uid: participant.uid, displayName:
        participant.displayName,
      });

    roomParticipants.set( participant.roomId, existingParticipants);

      (socket.data as any).participant =
        participant;

      console.log(
        `${participant.displayName} joined room ${participant.roomId}`
      );

      socket.to(participant.roomId).emit(
        "user-joined",
        {
          uid: participant.uid,
          displayName:
            participant.displayName,
        }
      );

      socket.emit("joined-room", {
        roomId: participant.roomId,
        socketId: socket.id,
      });

    }
  );

  socket.on(
    "leave-room",
    (roomId: string) => {

      socket.leave(roomId);

      console.log(
        `Socket ${socket.id} left room ${roomId}`
      );

    }
  );

  socket.on(
    "media-state-change",
    ({ roomId, uid, micOn, camOn }: { roomId: string; uid: string; micOn: boolean; camOn: boolean }) => {
      const participant = (socket.data as any).participant;
      if (!participant || participant.uid !== uid) return;
      socket.to(roomId).emit("user-media-state", { uid, micOn, camOn });
    }
  );

  socket.on("disconnect", () => {

    const participant =
      (socket.data as any).participant;

    if (!participant) return;
    
    const participants =
        roomParticipants.get(
          participant.roomId
        ) || [];

      const updatedParticipants =
        participants.filter(
          (p) => p.socketId !== socket.id
        );

      roomParticipants.set(
        participant.roomId,
        updatedParticipants
      );

    socket.to(participant.roomId).emit(
      "user-left",
      {
        uid: participant.uid,
        displayName:
          participant.displayName,
      }
    );

    console.log(
      `${participant.displayName} left room ${participant.roomId}`
    );

  });
};