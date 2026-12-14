"use client";

import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { AddVacancyWizard } from "@/components/recruitment/add-vacancy-wizard";

export default function AddVacancyPage() {
  const { openSidebar } = useDashboardShell();

  return (
    <>
      <Topbar
        breadcrumb="Recruitment / Job Vacancies / Add Vacancy"
        onOpenSidebar={openSidebar}
      />
      <AddVacancyWizard />
    </>
  );
}
