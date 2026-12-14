"use client";

import { PagePlaceholder } from "@/components/dashboard/page-placeholder";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";

type ModulePageProps = {
  breadcrumb: string;
  title: string;
  description?: string;
};

export function ModulePage({
  breadcrumb,
  title,
  description,
}: ModulePageProps) {
  const { openSidebar } = useDashboardShell();

  return (
    <PagePlaceholder
      breadcrumb={breadcrumb}
      title={title}
      description={description}
      onOpenSidebar={openSidebar}
    />
  );
}
