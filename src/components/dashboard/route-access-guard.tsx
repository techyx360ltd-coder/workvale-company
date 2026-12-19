"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { canAccessPath } from "@/lib/module-access";

/**
 * Blocks screens the user's plan or permissions do not cover, so a typed URL
 * shows a clear message instead of a page of failing requests.
 */
export function RouteAccessGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session, loading } = useCompanySession();

  if (loading || !session) return <>{children}</>;

  const allowed = canAccessPath(pathname, {
    entitlement: session.entitlement,
    permissions: session.user.permissions,
  });
  if (allowed) return <>{children}</>;

  return (
    <div className="px-6 pt-16 pb-8 lg:px-8">
      <div className="mx-auto max-w-lg rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <h1 className="text-xl font-semibold text-navy">
          You don&apos;t have access to this page
        </h1>
        <p className="mt-2 text-sm text-muted">
          Your role or your company&apos;s plan does not include this area. Ask
          your company administrator if you need access.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
