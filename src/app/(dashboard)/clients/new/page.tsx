"use client";

import { AddClientWizard } from "@/components/clients/add-client-wizard";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";

export default function AddClientCompanyPage() {
  const { openSidebar } = useDashboardShell();

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Client Companies / Add"
        onOpenSidebar={openSidebar}
      />
      <AddClientWizard />
    </>
  );
}
