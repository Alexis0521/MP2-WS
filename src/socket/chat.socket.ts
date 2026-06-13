import { Server, Socket } from "socket.io";
import { ChatMessage } from "../types/message.types";
import { db } from "../config/firebase";
import { QueryDocumentSnapshot } from "firebase-admin/firestore";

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

      const messages = snapshot.docs.map(
        (doc) => ({
          id: doc.id,
          ...doc.data(),
        })
      );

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