"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { COMPANY_TOKEN_KEY } from "@/lib/api";

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = window.localStorage.getItem(COMPANY_TOKEN_KEY);
    if (!token) {
      router.replace("/login");
      return;
    }
    setChecking(false);
  }, [router]);

  // Always keep children in the tree so Next can validate instant navigation.
  return (
    <>
      {children}
      {checking ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface text-sm text-muted">
          Loading workspace…
        </div>
      ) : null}
    </>
  );
}
