import { Express } from "express";
import swaggerUi from "swagger-ui-express";
import swaggerJSDoc from "swagger-jsdoc";

const swaggerOptions: swaggerJSDoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "API WebSockets - Salon de Estudio",
      version: "1.0.0",
      description: "Documentacion de eventos en tiempo real mediante Socket.io. EMIT: Eventos enviados por el cliente. LISTEN: Eventos recibidos por el cliente.",
    },
    tags: [
      { name: "Chat Socket", description: "Eventos de chat y persistencia de mensajes." },
      { name: "Room Socket", description: "Gestion de presencia y estados de perifericos en salas." },
      { name: "WebRTC Socket", description: "Senalizacion P2P para videollamadas." },
    ],
    paths: {
      "/socket.io/chat/send-message": {
        post: {
          tags: ["Chat Socket"],
          summary: "EMIT: Enviar mensaje",
          description: "Persiste el mensaje en la base de datos y lo retransmite a la sala.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ChatMessage" },
              },
            },
          },
          responses: { "200": { description: "Mensaje procesado." } },
        },
      },
      "/socket.io/chat/receive-message": {
        get: {
          tags: ["Chat Socket"],
          summary: "LISTEN: Recibir mensaje",
          description: "Escucha mensajes entrantes de otros usuarios en la sala.",
          responses: {
            "200": {
              description: "Mensaje recibido.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ChatMessage" },
                },
              },
            },
          },
        },
      },
      "/socket.io/chat/load-messages": {
        post: {
          tags: ["Chat Socket"],
          summary: "EMIT: Solicitar historial de mensajes",
          description: "Solicita los mensajes almacenados de una sala especifica.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { roomId: { type: "string" } },
                  required: ["roomId"],
                },
              },
            },
          },
          responses: { "200": { description: "Solicitud recibida." } },
        },
      },
      "/socket.io/chat/history-loaded": {
        get: {
          tags: ["Chat Socket"],
          summary: "LISTEN: Historial cargado",
          description: "Recibe el listado cronologico de mensajes de la sala con nombres de remitentes resueltos.",
          responses: {
            "200": {
              description: "Historial de la sala.",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/StoredMessage" },
                  },
                },
              },
            },
          },
        },
      },
      "/socket.io/room/join-room": {
        post: {
          tags: ["Room Socket"],
          summary: "EMIT: Unirse a sala",
          description: "Registra al usuario en una sala con el estado inicial de sus perifericos.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RoomParticipant" },
              },
            },
          },
          responses: { "200": { description: "Registro procesado." } },
        },
      },
      "/socket.io/room/joined-room": {
        get: {
          tags: ["Room Socket"],
          summary: "LISTEN: Confirmacion de union",
          description: "Confirma al cliente su ingreso a la sala junto con su socketId asignado.",
          responses: {
            "200": {
              description: "Datos de confirmacion.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      roomId: { type: "string" },
                      socketId: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/socket.io/room/introduction": {
        get: {
          tags: ["Room Socket"],
          summary: "LISTEN: Participantes iniciales",
          description: "Entrega al usuario que ingresa el listado y estado de los participantes actuales de la sala.",
          responses: {
            "200": {
              description: "Listado de participantes activos.",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/ActiveParticipantState" },
                  },
                },
              },
            },
          },
        },
      },
      "/socket.io/room/newUserConnected": {
        get: {
          tags: ["Room Socket"],
          summary: "LISTEN: Nuevo usuario conectado",
          description: "Notifica a la sala el ingreso de un nuevo participante para establecer la conexion P2P.",
          responses: {
            "200": {
              description: "Datos del nuevo participante.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ActiveParticipantState" },
                },
              },
            },
          },
        },
      },
      "/socket.io/room/media-state-change": {
        post: {
          tags: ["Room Socket"],
          summary: "EMIT: Cambiar estado de media",
          description: "Notifica cambios en el estado del microfono o camara del usuario.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    roomId: { type: "string" },
                    uid: { type: "string" },
                    micOn: { type: "boolean" },
                    camOn: { type: "boolean" },
                  },
                  required: ["roomId", "uid", "micOn", "camOn"],
                },
              },
            },
          },
          responses: { "200": { description: "Estado actualizado en servidor." } },
        },
      },
      "/socket.io/room/user-media-state": {
        get: {
          tags: ["Room Socket"],
          summary: "LISTEN: Estado de media de usuario",
          description: "Recibe las actualizaciones de microfono o camara de otros participantes.",
          responses: {
            "200": {
              description: "Cambio de estado multimedia.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      uid: { type: "string" },
                      micOn: { type: "boolean" },
                      camOn: { type: "boolean" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/socket.io/room/leave-room": {
        post: {
          tags: ["Room Socket"],
          summary: "EMIT: Salir de sala",
          description: "Remueve al cliente de los canales de la sala de forma explicita.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { roomId: { type: "string" } },
                  required: ["roomId"],
                },
              },
            },
          },
          responses: { "200": { description: "Salida exitosa." } },
        },
      },
      "/socket.io/room/userDisconnected": {
        get: {
          tags: ["Room Socket"],
          summary: "LISTEN: Usuario desconectado",
          description: "Notifica la desconexion de un socket para destruir su respectivo par en la malla WebRTC.",
          responses: {
            "200": {
              description: "Socket ID desconectado.",
              content: {
                "application/json": {
                  schema: { type: "string" },
                },
              },
            },
          },
        },
      },
      "/socket.io/webrtc/signal": {
        post: {
          tags: ["WebRTC Socket"],
          summary: "EMIT/LISTEN: Senalizacion WebRTC",
          description: "Canal bidireccional que actua como proxy de senalizacion P2P, redirigiendo datos SDP/ICE hacia el socket destino.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    to: { type: "string" },
                    from: { type: "string" },
                    data: { type: "object" },
                  },
                  required: ["to", "from", "data"],
                },
              },
            },
          },
          responses: { "200": { description: "Datos retransmitidos." } },
        },
      },
    },
    components: {
      schemas: {
        ChatMessage: {
          type: "object",
          properties: {
            roomId: { type: "string" },
            senderId: { type: "string" },
            senderName: { type: "string" },
            text: { type: "string" },
          },
          required: ["roomId", "senderId", "text"],
        },
        StoredMessage: {
          type: "object",
          properties: {
            id: { type: "string" },
            roomId: { type: "string" },
            senderId: { type: "string" },
            senderName: { type: "string" },
            text: { type: "string" },
            timestamp: {
              type: "object",
              properties: {
                _seconds: { type: "number" },
                _nanoseconds: { type: "number" },
              },
            },
          },
          required: ["id", "roomId", "senderId", "text"],
        },
        RoomParticipant: {
          type: "object",
          properties: {
            roomId: { type: "string" },
            uid: { type: "string" },
            displayName: { type: "string" },
            micOn: { type: "boolean" },
            camOn: { type: "boolean" },
          },
          required: ["roomId", "uid", "displayName", "micOn", "camOn"],
        },
        ActiveParticipantState: {
          type: "object",
          properties: {
            socketId: { type: "string" },
            uid: { type: "string" },
            displayName: { type: "string" },
            micOn: { type: "boolean" },
            camOn: { type: "boolean" },
          },
          required: ["socketId", "uid", "displayName", "micOn", "camOn"],
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJSDoc(swaggerOptions);

export const setupSwagger = (app: Express): void => {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
};