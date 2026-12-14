"use client";

import { AddContractWizard } from "@/components/contracts/add-contract-wizard";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";

export default function AddContractPage() {
  const { openSidebar } = useDashboardShell();

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Contracts & Deployments / Add Contract"
        onOpenSidebar={openSidebar}
      />
      <AddContractWizard />
    </>
  );
}
