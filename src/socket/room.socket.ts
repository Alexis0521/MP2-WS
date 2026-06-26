import { Server, Socket } from "socket.io";
import { RoomParticipant } from "../types/participant.types";

interface ParticipantEntry {
  socketId: string;
  uid: string;
  displayName: string;
  micOn: boolean;
  camOn: boolean;
  screenSharing: boolean;
}

const roomParticipants = new Map<string, ParticipantEntry[]>();

const activeScreenSharer = new Map<string, string | null>();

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
          screenSharing: p.screenSharing,
        }))
      );

      // Enviar existing-users con el estado real de los participantes existentes
      socket.emit( "existing-users", existingParticipants.map((p) => ({
        socketId: p.socketId,
        uid: p.uid,
        displayName: p.displayName,
        micOn: p.micOn,
        camOn: p.camOn,
        screenSharing: p.screenSharing,
      })));

      // Si el uid que se une es el compartidor activo, conservar su estado.
      const incomingScreenSharing =
        activeScreenSharer.get(participant.roomId) === participant.uid;

      // Agregar al nuevo participante con el estado real enviado por el cliente
      existingParticipants.push({
        socketId: socket.id,
        uid: participant.uid,
        displayName: participant.displayName,
        micOn: participant.micOn,
        camOn: participant.camOn,
        screenSharing: incomingScreenSharing,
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
          screenSharing: incomingScreenSharing,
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
          screenSharing: incomingScreenSharing,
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

  socket.on(
    "screen-share-request",
    ({ roomId, uid, action }: { roomId: string; uid: string; action: "start" | "stop" }) => {
      const participant = (socket.data as any).participant as RoomParticipant | undefined;
      if (!participant || participant.uid !== uid) return;
      if (!roomId) return;

      const currentSharer = activeScreenSharer.get(roomId) || null;

      if (action === "start") {
        if (currentSharer === uid) return;

        // Transferir: si había alguien, emitir stop para ese uid
        if (currentSharer && currentSharer !== uid) {
          const list = roomParticipants.get(roomId) || [];
          const prevIdx = list.findIndex((p) => p.uid === currentSharer);
          if (prevIdx !== -1) {
            list[prevIdx] = { ...list[prevIdx], screenSharing: false };
            roomParticipants.set(roomId, list);
          }
          io.to(roomId).emit("user-screen-share-state", {
            uid: currentSharer,
            sharing: false,
          });
        }

        // Activar al nuevo compartidor
        const list = roomParticipants.get(roomId) || [];
        const newIdx = list.findIndex((p) => p.uid === uid);
        if (newIdx !== -1) {
          list[newIdx] = { ...list[newIdx], screenSharing: true };
          roomParticipants.set(roomId, list);
        }
        activeScreenSharer.set(roomId, uid);

        io.to(roomId).emit("user-screen-share-state", {
          uid,
          sharing: true,
        });
        return;
      }

      if (action === "stop") {
        if (currentSharer !== uid) return;

        const list = roomParticipants.get(roomId) || [];
        const idx = list.findIndex((p) => p.uid === uid);
        if (idx !== -1) {
          list[idx] = { ...list[idx], screenSharing: false };
          roomParticipants.set(roomId, list);
        }
        activeScreenSharer.set(roomId, null);

        io.to(roomId).emit("user-screen-share-state", {
          uid,
          sharing: false,
        });
        return;
      }
    }
  );

  socket.on("disconnect", () => {

    const participant =
      (socket.data as any).participant as RoomParticipant | undefined;

    if (!participant) return;

    const roomId = participant.roomId;

    const participants =
        roomParticipants.get(
          roomId
        ) || [];

      const updatedParticipants =
        participants.filter(
          (p) => p.socketId !== socket.id
        );

      roomParticipants.set(
        roomId,
        updatedParticipants
      );

    // Si el que se desconecta era el compartidor activo, liberar y notificar
    if (activeScreenSharer.get(roomId) === participant.uid) {
      activeScreenSharer.set(roomId, null);
      io.to(roomId).emit("user-screen-share-state", {
        uid: participant.uid,
        sharing: false,
      });
    }

    // Notificar desconexión P2P
    socket.to(roomId).emit(
      "userDisconnected",
      socket.id
    );

    // Mantener user-left por compatibilidad
    socket.to(roomId).emit(
      "user-left",
      {
        uid: participant.uid,
        displayName:
          participant.displayName,
      }
    );

    console.log(
      `${participant.displayName} left room ${roomId}`
    );

  });
};
