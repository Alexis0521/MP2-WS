import { Server, Socket } from "socket.io";
import { RoomParticipant } from "../types/participant.types";

const roomParticipants = new Map<
  string,
  {
    socketId: string;
    uid: string;
    displayName: string;
    micOn: boolean;
    camOn: boolean;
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

      // Enviar peers existentes para iniciar P2P (con estado real de media)
      socket.emit(
        "introduction",
        existingParticipants.map((p) => ({
          socketId: p.socketId,
          uid: p.uid,
          displayName: p.displayName,
          micOn: p.micOn,
          camOn: p.camOn,
        }))
      );

      // Enviar existing-users con el estado real de los participantes existentes
      socket.emit( "existing-users", existingParticipants.map((p) => ({
        socketId: p.socketId,
        uid: p.uid,
        displayName: p.displayName,
        micOn: p.micOn,
        camOn: p.camOn,
      })));

      // Agregar al nuevo participante con el estado real enviado por el cliente
      existingParticipants.push({
        socketId: socket.id,
        uid: participant.uid,
        displayName: participant.displayName,
        micOn: participant.micOn,
        camOn: participant.camOn,
      });

    roomParticipants.set( participant.roomId, existingParticipants);

      (socket.data as any).participant =
        participant;

      console.log(
        `${participant.displayName} joined room ${participant.roomId}`
      );

      // Notificar a los demás con el estado real del nuevo peer
      socket.to(participant.roomId).emit(
        "newUserConnected",
        {
          socketId: socket.id,
          uid: participant.uid,
          displayName: participant.displayName,
          micOn: participant.micOn,
          camOn: participant.camOn,
        }
      );

      // Mantener user-joined por compatibilidad con estado real
      socket.to(participant.roomId).emit(
        "user-joined",
        {
          uid: participant.uid,
          displayName:
            participant.displayName,
          micOn: participant.micOn,
          camOn: participant.camOn,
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

      // Actualizar estado en el mapa de la sala
      const list = roomParticipants.get(roomId) || [];
      const idx = list.findIndex((p) => p.uid === uid);
      if (idx !== -1) {
        list[idx] = { ...list[idx], micOn, camOn };
        roomParticipants.set(roomId, list);
      }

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

    // Notificar desconexión P2P
    socket.to(participant.roomId).emit(
      "userDisconnected",
      socket.id
    );

    // Mantener user-left por compatibilidad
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
