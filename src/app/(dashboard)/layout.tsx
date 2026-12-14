import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell>
      {/* Pages that read the clock, route params or search params render in
          the browser; they need a Suspense boundary under cacheComponents. */}
      <Suspense fallback={null}>{children}</Suspense>
    </DashboardShell>
  );
}
