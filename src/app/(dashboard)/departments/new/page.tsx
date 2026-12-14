"use client";

import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { AddDepartmentWizard } from "@/components/org-structure/add-department-wizard";

export default function AddDepartmentPage() {
  const { openSidebar } = useDashboardShell();

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Departments & Locations / Add Department"
        onOpenSidebar={openSidebar}
      />
      <AddDepartmentWizard />
    </>
  );
}
