"use client";

import { useEffect } from "react";
import { logoutRequest, pingActivity } from "@/lib/api";
import { toast } from "@/lib/toast";

/** Shared across tabs, so activity in one tab keeps the others signed in. */
const LAST_ACTIVITY_KEY = "wv_company_last_activity";
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"] as const;
const STORE_THROTTLE_MS = 5_000;
const PING_INTERVAL_MS = 60_000;
const CHECK_INTERVAL_MS = 15_000;
const WARNING_BEFORE_MS = 60_000;

function readLastActivity() {
  const raw = Number(window.localStorage.getItem(LAST_ACTIVITY_KEY));
  return Number.isFinite(raw) && raw > 0 ? raw : Date.now();
}

/**
 * Signs the user out after the company's idle timeout. Background polling
 * does not count; only real interaction (pointer, keyboard, scroll) does.
 */
export function useIdleSignOut(timeoutSeconds: number | null | undefined) {
  useEffect(() => {
    if (!timeoutSeconds || timeoutSeconds <= 0) return;
    const timeoutMs = timeoutSeconds * 1000;
    let lastStored = 0;
    let lastPing = Date.now();
    let warned = false;
    let signingOut = false;

    window.localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));

    function onActivity() {
      const now = Date.now();
      warned = false;
      if (now - lastStored > STORE_THROTTLE_MS) {
        lastStored = now;
        window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      }
      if (now - lastPing > PING_INTERVAL_MS) {
        lastPing = now;
        void pingActivity();
      }
    }

    async function check() {
      if (signingOut) return;
      const idleMs = Date.now() - readLastActivity();
      if (idleMs >= timeoutMs) {
        signingOut = true;
        await logoutRequest();
        window.location.assign("/login?reason=idle");
        return;
      }
      if (!warned && timeoutMs - idleMs <= WARNING_BEFORE_MS) {
        warned = true;
        toast.info(
          "Still there?",
          "You'll be signed out in about a minute because of inactivity.",
        );
      }
    }

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }
    const interval = window.setInterval(() => void check(), CHECK_INTERVAL_MS);
    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
      window.clearInterval(interval);
    };
  }, [timeoutSeconds]);
}
