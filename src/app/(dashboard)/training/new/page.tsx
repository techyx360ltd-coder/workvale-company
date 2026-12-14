"use client";

import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { AddCourseWizard } from "@/components/workforce/add-course-wizard";

export default function AddCoursePage() {
  const { openSidebar } = useDashboardShell();

  return (
    <>
      <Topbar
        breadcrumb="Workforce Operations / Training & Development / Add Course"
        onOpenSidebar={openSidebar}
      />
      <AddCourseWizard />
    </>
  );
}
