"use client";

import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { getCompanyToken, REALTIME_BASE } from "@/lib/api";

type LiveRefreshOptions = {
  /** Socket.IO event that means "your data is stale, re-fetch". */
  event: string;
  /** Safety-net poll while the tab is visible (ms). 0 disables it. */
  pollMs?: number;
  /** Minimum gap between refreshes triggered by tab focus (ms). */
  focusGapMs?: number;
  /** Client-side debounce for bursts of socket events (ms). */
  debounceMs?: number;
};

/**
 * Keeps a screen fresh without reloads:
 *  1. server push  — a tenant-scoped "invalidated" event triggers a re-fetch
 *  2. tab focus    — returning to the tab re-fetches if data is old enough
 *  3. reconnect    — a (re)connected socket re-fetches to catch missed events
 *  4. slow poll    — fallback while visible, in case an event is dropped
 *
 * `refresh` should be a silent re-fetch (no loading flash).
 */
export function useLiveRefresh(
  refresh: () => void | Promise<void>,
  {
    event,
    pollMs = 90_000,
    focusGapMs = 15_000,
    debounceMs = 500,
  }: LiveRefreshOptions,
) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    let lastRun = Date.now();
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const run = () => {
      lastRun = Date.now();
      void refreshRef.current();
    };

    const runDebounced = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(run, debounceMs);
    };

    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRun >= focusGapMs) run();
    };

    const token = getCompanyToken();
    const socket = token
      ? io(`${REALTIME_BASE}/realtime`, {
          auth: { token },
          transports: ["websocket", "polling"],
        })
      : null;

    let connectedOnce = false;
    socket?.on(event, runDebounced);
    socket?.on("connect", () => {
      // Skip the first connect: the caller has just loaded fresh data.
      if (connectedOnce) runDebounced();
      connectedOnce = true;
    });

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onVisibility);

    if (pollMs > 0) {
      pollTimer = setInterval(() => {
        if (document.visibilityState === "visible") run();
      }, pollMs);
    }

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (pollTimer) clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onVisibility);
      socket?.removeAllListeners();
      socket?.disconnect();
    };
  }, [event, pollMs, focusGapMs, debounceMs]);
}
