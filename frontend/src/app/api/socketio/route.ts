import { Server as SocketIOServer } from "socket.io";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";

// Extend the global type to persist the Socket.IO server across hot-reloads
declare global {
  // eslint-disable-next-line no-var
  var _socketio: SocketIOServer | undefined;
}

export async function GET() {
  // Socket.IO needs to be initialized on the HTTP server level.
  // In Next.js App Router, we use a global singleton pattern.
  if (!global._socketio) {
    logger.info("Socket.IO server not yet initialized via custom server");
  }
  return NextResponse.json({
    status: "Socket.IO is managed via the custom server",
    connected: !!global._socketio,
  });
}
