"use client";

import Link from "next/link";
import { useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";

/** Non-blocking prompt shown when the company requires two-step verification. */
export function MfaSetupBanner() {
  const { session } = useCompanySession();
  const [dismissed, setDismissed] = useState(false);
  if (!session?.user.requiresMfaSetup || dismissed) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warning/30 bg-warning/10 px-6 py-3 text-sm text-navy lg:px-8">
      <p>
        Your company asks all staff to turn on two-step verification for extra
        account protection.
      </p>
      <div className="flex items-center gap-3">
        <Link
          href="/company-settings?section=account-security"
          className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white"
        >
          Set it up
        </Link>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-xs font-semibold text-muted hover:text-navy"
        >
          Later
        </button>
      </div>
    </div>
  );
}
