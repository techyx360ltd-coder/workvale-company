"use client";

import { DashboardHome } from "@/components/dashboard/dashboard-home";
import { Topbar } from "@/components/dashboard/topbar";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";

export function DashboardPageClient() {
  const { openSidebar } = useDashboardShell();

  return (
    <>
      <Topbar breadcrumb="Dashboard" onOpenSidebar={openSidebar} />
      <DashboardHome />
    </>
  );
}
