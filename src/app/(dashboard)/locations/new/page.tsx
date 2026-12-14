"use client";

import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { AddLocationWizard } from "@/components/org-structure/add-location-wizard";

export default function AddLocationPage() {
  const { openSidebar } = useDashboardShell();

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Departments & Locations / Add Location"
        onOpenSidebar={openSidebar}
      />
      <AddLocationWizard />
    </>
  );
}
