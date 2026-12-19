"use client";

import { useEffect, type ReactNode } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { logoutRequest } from "@/lib/api";

/** Must render inside CompanySessionProvider, which loads the signed-in user. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading } = useCompanySession();
  const signedOut = !loading && !session;

  useEffect(() => {
    if (!signedOut) return;
    // Also clears a stale session marker so the proxy stops letting us in.
    void logoutRequest().then(() => {
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.replace(`/login?next=${encodeURIComponent(next)}`);
    });
  }, [signedOut]);

  // Always keep children in the tree so Next can validate instant navigation.
  return (
    <>
      {children}
      {loading || signedOut ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface text-sm text-muted">
          Loading workspace…
        </div>
      ) : null}
    </>
  );
}
