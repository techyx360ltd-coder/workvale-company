"use client";

import Link from "next/link";

/**
 * Catches errors from pages outside the dashboard shell (sign-in, invites,
 * password reset). Errors inside the dashboard use (dashboard)/error.tsx.
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-6">
      <div role="alert" className="max-w-md text-center">
        <h1 className="text-2xl font-semibold text-navy">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted">
          An unexpected error stopped this page from loading. Try again, or go
          back to the dashboard.
        </p>
        {error.digest ? (
          <p className="mt-3 text-xs text-muted">Reference: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
