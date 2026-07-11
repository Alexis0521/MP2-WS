import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "socket.io";
import { registerRoomEvents } from "./socket/room.socket";
import { registerChatEvents } from "./socket/chat.socket";
import { registerWebRTCEvents } from "./socket/webrtc.socket";
import { db } from "./config/firebase";
import { setupSwagger } from "./config/swagger";


dotenv.config();

db.listCollections()
  .then(() => console.log("✅ Firestore conectado"))
  .catch((e: unknown) =>
  console.error("❌ Error Firestore:", e)
);

const app = express();

app.use(cors());
app.use(express.json());

setupSwagger(app);

app.get("/", (_, res) => {
  res.send("MP2 WebSocket Server funcionando");
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

io.on("connection", (socket) => {
  console.log(`Usuario conectado: ${socket.id}`);

  registerRoomEvents(io, socket);
  registerChatEvents(io, socket);
  registerWebRTCEvents(io, socket);

  socket.on("disconnect", () => {
    console.log(`Usuario desconectado: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  console.log(`Servidor WebSocket corriendo en puerto ${PORT}`);
});