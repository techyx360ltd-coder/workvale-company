import { io, type Socket } from "socket.io-client";
import { CLIENT_APP, REALTIME_BASE, refreshSession } from "@/lib/api";

const MAX_AUTH_RETRIES = 3;

/**
 * Socket authenticated by the company session cookie. The server drops
 * sockets whose access token has expired, so on a server-side disconnect we
 * refresh the session and reconnect (bounded, to avoid loops when signed out).
 */
export function createRealtimeSocket(): Socket {
  const socket = io(`${REALTIME_BASE}/realtime`, {
    auth: { app: CLIENT_APP },
    withCredentials: true,
    transports: ["websocket", "polling"],
  });

  let authRetries = 0;
  socket.on("connect", () => {
    authRetries = 0;
  });
  socket.on("disconnect", (reason) => {
    if (reason !== "io server disconnect" || authRetries >= MAX_AUTH_RETRIES) {
      return;
    }
    authRetries += 1;
    void refreshSession().then((ok) => {
      if (ok && !socket.connected) socket.connect();
    });
  });

  return socket;
}
