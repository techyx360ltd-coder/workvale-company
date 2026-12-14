"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createPipelineCandidate,
  getVacancySummary,
  listVacanciesApi,
  listVacancyPipeline,
  updatePipelineCandidate,
  type ApiVacancySummary,
} from "@/lib/api";
import {
  pipelineStageOptions,
  vacancyEmploymentOptions,
  vacancyStatusOptions,
  vacancyTabs,
  type JobVacancy,
  type PipelineCandidate,
  type PipelineStage,
  type VacanciesTab,
  type VacancyEmploymentType,
  type VacancyStatus,
} from "@/lib/demo-vacancies";
import { toast } from "@/lib/toast";
import {
  mapPipelineCandidate,
  mapVacancy,
  nextPipelineStage,
  toApiPipelineStage,
} from "@/lib/vacancy-map";

function VacancyStatusPill({ status }: { status: VacancyStatus }) {
  const styles: Record<VacancyStatus, string> = {
    Draft: "bg-surface text-muted",
    Open: "bg-primary-soft text-primary",
    Interviewing: "bg-[#fff4e5] text-warning",
    "Offer out": "bg-[#eef2ff] text-[#2857FF]",
    Filled: "bg-[#e8eef8] text-navy",
    "On hold": "bg-[#fff4e5] text-warning",
    Closed: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function StagePill({ stage }: { stage: PipelineStage }) {
  const styles: Record<PipelineStage, string> = {
    Applied: "bg-surface text-muted",
    Screening: "bg-[#eef2ff] text-[#2857FF]",
    Interview: "bg-[#fff4e5] text-warning",
    Offer: "bg-[#e8eef8] text-navy",
    Hired: "bg-primary-soft text-primary",
    Rejected: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[stage]}`}
    >
      {stage}
    </span>
  );
}

function Avatar({
  initials,
  accent,
}: {
  initials: string;
  accent: string;
}) {
  return (
    <span
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
      style={{ backgroundColor: accent }}
    >
      {initials}
    </span>
  );
}

export function JobVacanciesPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<VacanciesTab>("vacancies");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<VacancyStatus | "all">(
    "all",
  );
  const [employmentFilter, setEmploymentFilter] = useState<
    VacancyEmploymentType | "all"
  >("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [stageFilter, setStageFilter] = useState<PipelineStage | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailVacancy, setDetailVacancy] = useState<JobVacancy | null>(null);
  const [detailCandidate, setDetailCandidate] =
    useState<PipelineCandidate | null>(null);
  const [vacancies, setVacancies] = useState<JobVacancy[]>([]);
  const [pipeline, setPipeline] = useState<PipelineCandidate[]>([]);
  const [stats, setStats] = useState<ApiVacancySummary>({
    open: 0,
    toFill: 0,
    inPipeline: 0,
    hired: 0,
  });
  const [composeCandidate, setComposeCandidate] = useState(false);

  async function refresh() {
    const [vacancyRes, pipelineRes, summary] = await Promise.all([
      listVacanciesApi(),
      listVacancyPipeline(),
      getVacancySummary(),
    ]);
    setVacancies(vacancyRes.items.map(mapVacancy));
    setPipeline(pipelineRes.items.map(mapPipelineCandidate));
    setStats(summary);
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load vacancies",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const clients = useMemo(() => {
    const names = [
      ...vacancies.map((row) => row.clientCompany),
      ...pipeline.map((row) => row.clientCompany),
    ].filter((value): value is string => Boolean(value));
    return Array.from(new Set(names)).sort();
  }, [vacancies, pipeline]);

  const filteredVacancies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vacancies.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (employmentFilter !== "all" && row.employmentType !== employmentFilter) {
        return false;
      }
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== clientCompany
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.reference.toLowerCase().includes(q) ||
        row.workLocation.toLowerCase().includes(q) ||
        row.recruiter.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [vacancies, search, statusFilter, employmentFilter, clientCompany]);

  const filteredPipeline = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pipeline.filter((row) => {
      if (stageFilter !== "all" && row.stage !== stageFilter) return false;
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== clientCompany
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        row.candidateName.toLowerCase().includes(q) ||
        row.vacancyTitle.toLowerCase().includes(q) ||
        row.source.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [pipeline, search, stageFilter, clientCompany]);

  const totalItems =
    tab === "vacancies" ? filteredVacancies.length : filteredPipeline.length;

  const pagedVacancies = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredVacancies.slice(start, start + pageSize);
  }, [filteredVacancies, page, pageSize]);

  const pagedPipeline = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredPipeline.slice(start, start + pageSize);
  }, [filteredPipeline, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [
    tab,
    search,
    statusFilter,
    employmentFilter,
    clientCompany,
    stageFilter,
    pageSize,
  ]);

  async function advanceCandidate(row: PipelineCandidate) {
    const next = nextPipelineStage(row.stage);
    if (!next) {
      toast.info("Already final", `${row.candidateName} is ${row.stage}.`);
      return;
    }
    try {
      const updated = await updatePipelineCandidate(row.id, {
        stage: toApiPipelineStage(next),
      });
      setPipeline((current) =>
        current.map((item) =>
          item.id === row.id ? mapPipelineCandidate(updated) : item,
        ),
      );
      setDetailCandidate((current) =>
        current?.id === row.id ? mapPipelineCandidate(updated) : current,
      );
      const summary = await getVacancySummary();
      setStats(summary);
      const vacancyRes = await listVacanciesApi();
      setVacancies(vacancyRes.items.map(mapVacancy));
      toast.success("Stage updated", `${row.candidateName} is now ${next}.`);
    } catch (error) {
      toast.error(
        "Unable to update stage",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function exportCsv() {
    let header: string[] = [];
    let lines: string[] = [];
    if (tab === "vacancies") {
      header = [
        "Reference",
        "Title",
        "Client",
        "Location",
        "Type",
        "Openings",
        "Filled",
        "Applicants",
        "Status",
        "Recruiter",
      ];
      lines = filteredVacancies.map((row) =>
        [
          row.reference,
          row.title,
          row.clientCompany ?? "Internal",
          row.workLocation,
          row.employmentType,
          String(row.openings),
          String(row.filled),
          String(row.applicants),
          row.status,
          row.recruiter,
        ]
          .map(csvCell)
          .join(","),
      );
    } else {
      header = [
        "Candidate",
        "Vacancy",
        "Client",
        "Stage",
        "Source",
        "Score",
        "Last activity",
      ];
      lines = filteredPipeline.map((row) =>
        [
          row.candidateName,
          row.vacancyTitle,
          row.clientCompany ?? "Internal",
          row.stage,
          row.source,
          row.score != null ? String(row.score) : "",
          row.lastActivityLabel,
        ]
          .map(csvCell)
          .join(","),
      );
    }
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `job-${tab}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export ready", "Your CSV download has started.");
  }

  function vacancyActions(row: JobVacancy): RowActionItem[] {
    return [
      { label: "View details", onClick: () => setDetailVacancy(row) },
      {
        label: "View pipeline",
        onClick: () => {
          setTab("pipeline");
          setSearch(row.title);
        },
      },
      {
        label: "View candidates",
        onClick: () =>
          router.push(
            `/candidates?vacancy=${encodeURIComponent(row.id)}`,
          ),
      },
      {
        label: "Edit vacancy",
        separatorBefore: true,
        onClick: () =>
          router.push(`/job-vacancies/${encodeURIComponent(row.id)}/edit`),
      },
    ];
  }

  function pipelineActions(row: PipelineCandidate): RowActionItem[] {
    return [
      { label: "View details", onClick: () => setDetailCandidate(row) },
      {
        label: "Open vacancy",
        onClick: () => {
          const vacancy = vacancies.find((item) => item.id === row.vacancyId);
          if (vacancy) setDetailVacancy(vacancy);
        },
      },
      {
        label: "View candidate",
        onClick: () =>
          router.push(
            `/candidates?vacancy=${encodeURIComponent(row.vacancyId)}`,
          ),
      },
      {
        label: "Advance stage",
        separatorBefore: true,
        onClick: () => {
          void advanceCandidate(row);
        },
      },
    ];
  }

  return (
    <>
      <Topbar
        breadcrumb="Recruitment / Job Vacancies"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Job Vacancies
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Open roles for client sites and internal teams, with the hiring
              pipeline in one place.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            <Link
              href="/candidates"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Candidates
            </Link>
            <button
              type="button"
              onClick={() => setComposeCandidate(true)}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Add candidate
            </button>
            <Link
              href="/job-vacancies/new"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              New vacancy
            </Link>
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Export
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Open vacancies"
            value={String(stats.open)}
            hint="Hiring in flight"
            tone="success"
          />
          <StatCard
            label="Slots to fill"
            value={String(stats.toFill)}
            hint="Openings minus hired"
            tone="warning"
          />
          <StatCard
            label="In pipeline"
            value={String(stats.inPipeline)}
            hint="Active candidates"
            tone="muted"
          />
          <StatCard
            label="Hired"
            value={String(stats.hired)}
            hint="This hiring set"
            tone="success"
          />
        </div>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-5">
            {vacancyTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold ${
                  tab === item.id
                    ? "bg-navy text-white"
                    : "bg-surface text-muted hover:text-navy"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-3 border-b border-border px-4 py-4 sm:px-5">
            <label className="relative block">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  tab === "pipeline"
                    ? "Search candidate, vacancy, or source"
                    : "Search title, reference, location, or recruiter"
                }
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {tab === "vacancies" ? (
                <>
                  <CustomSelect
                    label="Status"
                    value={statusFilter}
                    onChange={(value) =>
                      setStatusFilter(value as VacancyStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      ...vacancyStatusOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Employment"
                    value={employmentFilter}
                    onChange={(value) =>
                      setEmploymentFilter(
                        value as VacancyEmploymentType | "all",
                      )
                    }
                    options={[
                      { value: "all", label: "All types" },
                      ...vacancyEmploymentOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Client / scope"
                    value={clientCompany}
                    onChange={setClientCompany}
                    options={[
                      { value: "all", label: "All scopes" },
                      { value: "internal", label: "Internal only" },
                      ...clients.map((name) => ({ value: name, label: name })),
                    ]}
                  />
                </>
              ) : (
                <>
                  <CustomSelect
                    label="Stage"
                    value={stageFilter}
                    onChange={(value) =>
                      setStageFilter(value as PipelineStage | "all")
                    }
                    options={[
                      { value: "all", label: "All stages" },
                      ...pipelineStageOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Client / scope"
                    value={clientCompany}
                    onChange={setClientCompany}
                    options={[
                      { value: "all", label: "All scopes" },
                      { value: "internal", label: "Internal only" },
                      ...clients.map((name) => ({ value: name, label: name })),
                    ]}
                  />
                </>
              )}
            </div>
          </div>

          {tab === "vacancies" ? (
            <VacancyTable
              rows={pagedVacancies}
              empty={filteredVacancies.length === 0}
              actions={vacancyActions}
              onSelect={setDetailVacancy}
            />
          ) : (
            <PipelineTable
              rows={pagedPipeline}
              empty={filteredPipeline.length === 0}
              actions={pipelineActions}
              onSelect={setDetailCandidate}
            />
          )}

          {totalItems > 0 ? (
            <TablePagination
              page={page}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              itemLabel={tab === "vacancies" ? "vacancies" : "candidates"}
            />
          ) : null}
        </section>
      </div>

      {detailVacancy ? (
        <VacancyDetailModal
          record={detailVacancy}
          onClose={() => setDetailVacancy(null)}
          onPipeline={() => {
            setSearch(detailVacancy.title);
            setTab("pipeline");
            setDetailVacancy(null);
          }}
        />
      ) : null}
      {detailCandidate ? (
        <PipelineDetailModal
          record={detailCandidate}
          onClose={() => setDetailCandidate(null)}
          onAdvance={() => {
            void advanceCandidate(detailCandidate);
          }}
        />
      ) : null}
      {composeCandidate ? (
        <AddCandidateModal
          vacancies={vacancies}
          onClose={() => setComposeCandidate(false)}
          onCreated={async () => {
            setComposeCandidate(false);
            await refresh();
          }}
        />
      ) : null}
    </>
  );
}

function csvCell(value: string) {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: "success" | "warning" | "danger" | "muted";
}) {
  const hintClass =
    tone === "success"
      ? "text-primary"
      : tone === "warning"
        ? "text-warning"
        : tone === "danger"
          ? "text-danger"
          : "text-muted";

  return (
    <article className="rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
        {value}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}

function EmptyList({ message }: { message: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm text-muted">{message}</p>
    </div>
  );
}

function VacancyTable({
  rows,
  empty,
  actions,
  onSelect,
}: {
  rows: JobVacancy[];
  empty: boolean;
  actions: (row: JobVacancy) => RowActionItem[];
  onSelect: (row: JobVacancy) => void;
}) {
  if (empty) {
    return <EmptyList message="No vacancies match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[960px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Role</th>
            <th className="px-5 py-3 font-medium">Reference</th>
            <th className="px-5 py-3 font-medium">Assignment</th>
            <th className="px-5 py-3 font-medium">Slots</th>
            <th className="px-5 py-3 font-medium">Applicants</th>
            <th className="px-5 py-3 font-medium">Recruiter</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onSelect(row)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <p className="font-semibold text-navy">{row.title}</p>
                <p className="text-xs text-muted">
                  {row.employmentType} · {row.department}
                </p>
              </td>
              <td className="px-5 py-3.5 font-medium text-navy">
                {row.reference}
              </td>
              <td className="px-5 py-3.5">
                <p className="text-navy">{row.clientCompany ?? "Internal"}</p>
                <p className="text-xs text-muted">{row.workLocation}</p>
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {row.filled}/{row.openings}
              </td>
              <td className="px-5 py-3.5 text-muted">{row.applicants}</td>
              <td className="px-5 py-3.5 text-muted">{row.recruiter}</td>
              <td className="px-5 py-3.5">
                <VacancyStatusPill status={row.status} />
              </td>
              <td
                className="px-5 py-3.5 text-right"
                onClick={(event) => event.stopPropagation()}
              >
                <RowActionsMenu
                  aria-label={`Actions for ${row.reference}`}
                  widthClassName="w-52"
                  items={actions(row)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PipelineTable({
  rows,
  empty,
  actions,
  onSelect,
}: {
  rows: PipelineCandidate[];
  empty: boolean;
  actions: (row: PipelineCandidate) => RowActionItem[];
  onSelect: (row: PipelineCandidate) => void;
}) {
  if (empty) {
    return <EmptyList message="No pipeline records match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[920px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Candidate</th>
            <th className="px-5 py-3 font-medium">Vacancy</th>
            <th className="px-5 py-3 font-medium">Stage</th>
            <th className="px-5 py-3 font-medium">Source</th>
            <th className="px-5 py-3 font-medium">Score</th>
            <th className="px-5 py-3 font-medium">Last activity</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onSelect(row)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar initials={row.initials} accent={row.accent} />
                  <div>
                    <p className="font-semibold text-navy">{row.candidateName}</p>
                    <p className="text-xs text-muted">
                      {row.clientCompany ?? "Internal"}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-3.5 text-navy">{row.vacancyTitle}</td>
              <td className="px-5 py-3.5">
                <StagePill stage={row.stage} />
              </td>
              <td className="px-5 py-3.5 text-muted">{row.source}</td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {row.score != null ? row.score : "—"}
              </td>
              <td className="px-5 py-3.5 text-muted">{row.lastActivityLabel}</td>
              <td
                className="px-5 py-3.5 text-right"
                onClick={(event) => event.stopPropagation()}
              >
                <RowActionsMenu
                  aria-label={`Actions for ${row.candidateName}`}
                  widthClassName="w-52"
                  items={actions(row)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
          <div>
            <h3 className="text-lg font-semibold text-navy">{title}</h3>
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy"
            aria-label="Close"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

function VacancyDetailModal({
  record,
  onClose,
  onPipeline,
}: {
  record: JobVacancy;
  onClose: () => void;
  onPipeline: () => void;
}) {
  return (
    <ModalShell
      title={record.title}
      subtitle={`${record.reference} · ${record.employmentType}`}
      onClose={onClose}
    >
      <VacancyStatusPill status={record.status} />
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile
          label="Client / scope"
          value={record.clientCompany ?? "Internal"}
        />
        <DetailTile label="Location" value={record.workLocation} />
        <DetailTile label="Department" value={record.department} />
        <DetailTile label="Recruiter" value={record.recruiter} />
        <DetailTile
          label="Slots"
          value={`${record.filled} filled of ${record.openings}`}
        />
        <DetailTile label="Applicants" value={String(record.applicants)} />
        <DetailTile label="Posted" value={record.postedLabel} />
        <DetailTile label="Close" value={record.closeLabel} />
        <DetailTile label="Salary" value={record.salaryRange} />
        <DetailTile label="Summary" value={record.summary} multiline />
        <DetailTile label="Requirements" value={record.requirements} multiline />
      </dl>
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onPipeline}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          View pipeline
        </button>
        <Link
          href={`/job-vacancies/${encodeURIComponent(record.id)}/edit`}
          className="rounded-xl border border-border px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-surface"
        >
          Edit vacancy
        </Link>
      </div>
    </ModalShell>
  );
}

function PipelineDetailModal({
  record,
  onClose,
  onAdvance,
}: {
  record: PipelineCandidate;
  onClose: () => void;
  onAdvance: () => void;
}) {
  return (
    <ModalShell
      title={record.candidateName}
      subtitle={`${record.vacancyTitle} · ${record.clientCompany ?? "Internal"}`}
      onClose={onClose}
    >
      <div className="flex items-center gap-3">
        <Avatar initials={record.initials} accent={record.accent} />
        <div>
          <p className="font-semibold text-navy">{record.candidateName}</p>
          <p className="text-xs text-muted">{record.source}</p>
        </div>
      </div>
      <div className="mt-4">
        <StagePill stage={record.stage} />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Vacancy" value={record.vacancyTitle} />
        <DetailTile
          label="Score"
          value={record.score != null ? String(record.score) : "—"}
        />
        <DetailTile label="Last activity" value={record.lastActivityLabel} />
        <DetailTile label="Notes" value={record.notes} multiline />
      </dl>
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onAdvance}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Advance stage
        </button>
        <Link
          href={`/candidates?vacancy=${encodeURIComponent(record.vacancyId)}`}
          className="rounded-xl border border-border px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-surface"
        >
          Open candidates
        </Link>
      </div>
    </ModalShell>
  );
}

function DetailTile({
  label,
  value,
  multiline,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-border bg-surface/50 px-3 py-3 ${
        multiline ? "col-span-2" : ""
      }`}
    >
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd className={`mt-1 text-navy ${multiline ? "whitespace-pre-wrap" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

function AddCandidateModal({
  vacancies,
  onClose,
  onCreated,
}: {
  vacancies: JobVacancy[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [vacancyId, setVacancyId] = useState(vacancies[0]?.id ?? "");
  const [candidateName, setCandidateName] = useState("");
  const [source, setSource] = useState("Direct");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!vacancyId || candidateName.trim().length < 2) {
      toast.error("Missing details", "Choose a vacancy and enter a candidate name.");
      return;
    }
    setSaving(true);
    try {
      await createPipelineCandidate({
        vacancyId,
        candidateName: candidateName.trim(),
        source: source.trim() || "Direct",
        notes: notes.trim() || undefined,
      });
      toast.success("Candidate added", "They now appear in the pipeline.");
      await onCreated();
    } catch (error) {
      toast.error(
        "Unable to add candidate",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Add candidate"
      subtitle="Attach someone to a vacancy pipeline."
      onClose={onClose}
    >
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Vacancy
          <select
            className="mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy"
            value={vacancyId}
            onChange={(event) => setVacancyId(event.target.value)}
          >
            {vacancies.map((row) => (
              <option key={row.id} value={row.id}>
                {row.title} · {row.reference}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Candidate name
          <input
            className="mt-1 h-11 w-full rounded-xl border border-border px-3 text-sm text-navy"
            value={candidateName}
            onChange={(event) => setCandidateName(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Source
          <input
            className="mt-1 h-11 w-full rounded-xl border border-border px-3 text-sm text-navy"
            value={source}
            onChange={(event) => setSource(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Notes
          <textarea
            className="mt-1 min-h-[80px] w-full rounded-xl border border-border px-3 py-2 text-sm text-navy"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={saving || vacancies.length === 0}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Add to pipeline
        </button>
      </div>
    </ModalShell>
  );
}
