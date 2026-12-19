"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Socket } from "socket.io-client";
import { createRealtimeSocket } from "@/lib/realtime";

const RealtimeContext = createContext<Socket | null>(null);

/** Holds one shared /realtime socket for the signed-in company tab. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const instance = createRealtimeSocket();
    setSocket(instance);
    return () => {
      instance.removeAllListeners();
      instance.disconnect();
      setSocket(null);
    };
  }, []);

  return (
    <RealtimeContext.Provider value={socket}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtimeSocket() {
  return useContext(RealtimeContext);
}
