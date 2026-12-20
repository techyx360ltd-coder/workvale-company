import Link from "next/link";

/** Shown inside the dashboard shell when a record id does not exist. */
export default function DashboardNotFound() {
  return (
    <div className="px-6 pt-16 pb-8 lg:px-8">
      <div className="mx-auto max-w-lg rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-2 text-xl font-semibold text-navy">
          We couldn&apos;t find that
        </h1>
        <p className="mt-2 text-sm text-muted">
          It may have been removed, or the link may be out of date.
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
