"use client";

import Link from "next/link";

/** Catches errors inside a dashboard page. The sidebar and top bar stay usable. */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="px-6 pt-16 pb-8 lg:px-8">
      <div
        role="alert"
        className="mx-auto max-w-lg rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
      >
        <h1 className="text-xl font-semibold text-navy">
          This page hit a problem
        </h1>
        <p className="mt-2 text-sm text-muted">
          Try loading it again. Your other pages still work.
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
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
