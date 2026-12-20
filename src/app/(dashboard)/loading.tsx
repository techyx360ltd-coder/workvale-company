/** Shown inside the dashboard shell while a page's data or code loads. */
export default function DashboardLoading() {
  return (
    <div
      className="space-y-6 px-6 pt-8 pb-8 lg:px-8"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Loading page</span>

      <div className="space-y-3">
        <div className="h-7 w-56 max-w-full animate-pulse rounded bg-border/60" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-border/60" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-2xl bg-border/60"
          />
        ))}
      </div>

      <div className="h-80 animate-pulse rounded-2xl bg-border/60" />
    </div>
  );
}
