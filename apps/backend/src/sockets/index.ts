import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import type { SocketServerToClientEvents } from "@platform/shared-types";
import { env, getAllowedOrigins } from "../config/env.js";
import { logger } from "../config/logger.js";
import { DEFAULT_LOCAL_USER } from "../middleware/auth.js";

let ioInstance: SocketIOServer<Record<string, never>, SocketServerToClientEvents> | null = null;

export function initSocketServer(
  httpServer: HttpServer
): SocketIOServer<Record<string, never>, SocketServerToClientEvents> {
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: getAllowedOrigins(env),
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    socket.data.userId = DEFAULT_LOCAL_USER.id;
    next();
  });

  ioInstance.on("connection", (socket) => {
    const userId = socket.data.userId as string | undefined;
    if (userId) {
      const room = `user:${userId}`;
      void socket.join(room);
      logger.debug({ userId, socketId: socket.id }, "Socket connected to local user room");
    }

    socket.on("disconnect", (reason) => {
      logger.debug({ userId, socketId: socket.id, reason }, "Socket disconnected");
    });
  });

  return ioInstance;
}

export function emitToUser<E extends keyof SocketServerToClientEvents>(
  userId: string,
  event: E,
  payload: Parameters<SocketServerToClientEvents[E]>[0]
): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit(event, ...( [payload] as Parameters<SocketServerToClientEvents[E]> ));
}

export async function closeSocketServer(): Promise<void> {
  if (!ioInstance) return;
  await new Promise<void>((resolve) => {
    ioInstance?.close(() => resolve());
  });
  ioInstance = null;
}
