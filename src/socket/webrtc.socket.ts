import { Server, Socket } from "socket.io";

export const registerWebRTCEvents = (
  _io: Server,
  socket: Socket
) => {

  // Patrón del profesor: relay de señalización P2P
  socket.on(
    "signal",
    (to: string, from: string, data: any) => {
      socket.to(to).emit("signal", to, from, data);
    }
  );

  // Los eventos offer/answer/ice-candidate ya no se usan con simple-peer.
  // Se mantienen comentados por si se necesitan en el futuro.
  // socket.on("offer", ...);
  // socket.on("answer", ...);
  // socket.on("ice-candidate", ...);

};
