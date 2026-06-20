import { Server, Socket } from "socket.io";
import { ChatMessage, StoredMessage } from "../types/message.types";
import { db } from "../config/firebase";

export const registerChatEvents = (
  io: Server,
  socket: Socket
) => {

  socket.on(
  "send-message",
  async (message: ChatMessage) => {

    try {

      await db.collection("messages").add({
        roomId: message.roomId,
        senderId: message.senderId,
        senderName: message.senderName || "",
        text: message.text,
        timestamp: new Date(),
      });

      console.log(
        `[${message.roomId}] ${message.senderId}: ${message.text}`
      );

      io.to(message.roomId).emit(
        "receive-message",
        message
      );

    } catch (error) {

      console.error(
        "Error guardando mensaje:",
        error
      );

    }
  }
);

socket.on(
  "load-messages",
  async (roomId: string) => {

    try {

      const snapshot = await db
        .collection("messages")
        .where("roomId", "==", roomId)
        .orderBy("timestamp", "asc")
        .get();

      const rawMessages: StoredMessage[] = snapshot.docs.map(
        (doc: any) => ({
          id: doc.id,
          ...(doc.data() as Omit<StoredMessage, "id">),
        })
      );

      // Resolve missing senderNames from users collection
      const senderIdsNeedingName = new Set<string>();
      for (const m of rawMessages) {
        if (!m.senderName && m.senderId) {
          senderIdsNeedingName.add(m.senderId);
        }
      }

      const nameMap = new Map<string, string>();
      if (senderIdsNeedingName.size > 0) {
        const userRefs = Array.from(senderIdsNeedingName).map((uid) =>
          db.collection("users").doc(uid)
        );
        const userDocs = await db.getAll(...userRefs);
        for (const doc of userDocs) {
          if (doc.exists) {
            const data = doc.data()!;
            const fullName = `${data.firstName || ""} ${data.lastName || ""}`.trim();
            nameMap.set(doc.id, fullName || doc.id.slice(0, 8));
          }
        }
      }

      const messages = rawMessages.map((m: StoredMessage) => ({
        ...m,
        senderName: m.senderName || nameMap.get(m.senderId) || m.senderId.slice(0, 8),
      }));

      socket.emit(
        "history-loaded",
        messages
      );

    } catch (error) {

      console.error(
        "Error cargando historial:",
        error
      );

    }
  }
);

};