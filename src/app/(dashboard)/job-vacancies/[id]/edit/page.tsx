"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { AddVacancyWizard } from "@/components/recruitment/add-vacancy-wizard";
import { getVacancy } from "@/lib/api";
import { type JobVacancy } from "@/lib/demo-vacancies";
import { mapVacancy } from "@/lib/vacancy-map";

export default function EditVacancyPage() {
  const { openSidebar } = useDashboardShell();
  const params = useParams<{ id: string }>();
  const [vacancy, setVacancy] = useState<JobVacancy | null | undefined>(
    undefined,
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const row = await getVacancy(params.id);
        if (!cancelled) setVacancy(mapVacancy(row));
      } catch {
        if (!cancelled) setVacancy(null);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  return (
    <>
      <Topbar
        breadcrumb="Recruitment / Job Vacancies / Edit Vacancy"
        onOpenSidebar={openSidebar}
      />
      {vacancy === undefined ? (
        <p className="px-6 pt-8 text-sm text-muted lg:px-8">Loading vacancy…</p>
      ) : vacancy ? (
        <AddVacancyWizard vacancy={vacancy} />
      ) : (
        <div className="max-w-lg space-y-3 px-6 pt-8 lg:px-8">
          <h1 className="text-2xl font-semibold text-navy">Vacancy not found</h1>
          <p className="text-sm text-muted">
            This role is not in the current catalogue. It may have been removed
            from this session.
          </p>
          <Link
            href="/job-vacancies"
            className="inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Back to vacancies
          </Link>
        </div>
      )}
    </>
  );
}
