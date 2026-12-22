"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { RichTextContent } from "@/components/ui/rich-text-editor";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import { StatCard } from "@/components/ui/stat-card";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  getVacancySummary,
  listVacanciesApi,
  listVacancyPipeline,
  updatePipelineCandidate,
  type ApiVacancySummary,
} from "@/lib/api";
import { getCareersLink, type ApiCareersLink } from "@/lib/api/recruitment";
import {
  StageChangeDialog,
  type StageChangeRequest,
} from "./stage-change-dialog";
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

const vacancyStatusTone: Record<VacancyStatus, PillTone> = {
  Draft: "muted",
  Open: "success",
  Interviewing: "warning",
  "Offer out": "accent",
  Filled: "navy",
  "On hold": "warning",
  Closed: "muted",
};

const stageTone: Record<PipelineStage, PillTone> = {
  Applied: "muted",
  Screening: "accent",
  Interview: "warning",
  Offer: "navy",
  Hired: "success",
  Rejected: "danger",
};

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
  const [stageChange, setStageChange] = useState<
    (StageChangeRequest & { row: PipelineCandidate }) | null
  >(null);
  const [stageBusy, setStageBusy] = useState(false);
  const [careersLink, setCareersLink] = useState<ApiCareersLink | null>(null);

  useEffect(() => {
    getCareersLink()
      .then(setCareersLink)
      .catch(() => undefined);
  }, []);

  async function copyLink(url: string, label: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(
        `${label} copied`,
        careersLink?.live === false
          ? "Heads up: the careers page goes live once recruitment is active on your plan."
          : url,
      );
    } catch {
      toast.error("Unable to copy", url);
    }
  }

  function acceptsApplications(row: JobVacancy) {
    return row.status === "Open" || row.status === "Interviewing";
  }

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

  function advanceCandidate(row: PipelineCandidate) {
    const next = nextPipelineStage(row.stage);
    if (!next) {
      toast.info("Already final", `${row.candidateName} is ${row.stage}.`);
      return;
    }
    setStageChange({
      row,
      candidateName: row.candidateName,
      email: row.email,
      toStage: next,
    });
  }

  async function applyStageChange(notifyCandidate: boolean) {
    if (!stageChange) return;
    const { row, toStage: next } = stageChange;
    setStageBusy(true);
    try {
      const updated = await updatePipelineCandidate(row.id, {
        stage: toApiPipelineStage(next),
        notifyCandidate,
      });
      setStageChange(null);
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
      toast.success(
        "Stage updated",
        updated.candidateNotified
          ? `${row.candidateName} is now ${next} and was notified by email.`
          : `${row.candidateName} is now ${next}.`,
      );
    } catch (error) {
      toast.error(
        "Unable to update stage",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setStageBusy(false);
    }
  }

  function vacancyActions(row: JobVacancy): RowActionItem[] {
    const jobUrl =
      careersLink && acceptsApplications(row)
        ? `${careersLink.url}/${row.id}`
        : null;
    const shareItems: RowActionItem[] = jobUrl
      ? [
          {
            label: "Copy job link",
            separatorBefore: true,
            onClick: () => void copyLink(jobUrl, "Job link"),
          },
          {
            label: "View on careers page",
            onClick: () => window.open(jobUrl, "_blank", "noopener,noreferrer"),
          },
        ]
      : [];
    return [
      { label: "View details", onClick: () => setDetailVacancy(row) },
      ...shareItems,
      {
        label: "View pipeline",
        separatorBefore: shareItems.length > 0,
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
            `/candidates?vacancy=${encodeURIComponent(row.vacancyId)}&candidate=${encodeURIComponent(row.id)}`,
          ),
      },
      {
        label: "Advance stage",
        separatorBefore: true,
        onClick: () => advanceCandidate(row),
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
            {careersLink ? (
              <>
                <a
                  href={careersLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-navy hover:bg-surface"
                >
                  Careers page
                </a>
                <button
                  type="button"
                  onClick={() => void copyLink(careersLink.url, "Careers link")}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-navy hover:bg-surface"
                >
                  Copy careers link
                </button>
              </>
            ) : null}
            <Link
              href="/job-vacancies/new"
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-primary-hover"
            >
              New vacancy
            </Link>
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
            />
          ) : (
            <PipelineTable
              rows={pagedPipeline}
              empty={filteredPipeline.length === 0}
              actions={pipelineActions}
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
          onAdvance={() => advanceCandidate(detailCandidate)}
        />
      ) : null}
      {stageChange ? (
        <StageChangeDialog
          key={`${stageChange.row.id}-${stageChange.toStage}`}
          request={stageChange}
          busy={stageBusy}
          onConfirm={(notify) => void applyStageChange(notify)}
          onCancel={() => setStageChange(null)}
        />
      ) : null}
    </>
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
}: {
  rows: JobVacancy[];
  empty: boolean;
  actions: (row: JobVacancy) => RowActionItem[];
}) {
  if (empty) {
    return <EmptyList message="No vacancies match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <DataTable
        stickyHeader
        caption="Job vacancies"
        rows={rows}
        rowKey={(row) => row.id}
        tableClassName="min-w-[960px] whitespace-nowrap"
        rowClassName="transition hover:bg-surface"
        columns={[
          {
            id: "role",
            header: "Role",
            cell: (row) => (
              <>
                <p className="font-semibold text-navy">{row.title}</p>
                <p className="text-xs text-muted">
                  {row.employmentType} · {row.department}
                </p>
              </>
            ),
          },
          {
            id: "reference",
            header: "Reference",
            className: "font-medium text-navy",
            cell: (row) => row.reference,
          },
          {
            id: "assignment",
            header: "Assignment",
            cell: (row) => (
              <>
                <p className="text-navy">{row.clientCompany ?? "Internal"}</p>
                <p className="text-xs text-muted">{row.workLocation}</p>
              </>
            ),
          },
          {
            id: "slots",
            header: "Slots",
            className: "font-semibold text-navy",
            cell: (row) => `${row.filled}/${row.openings}`,
          },
          {
            id: "applicants",
            header: "Applicants",
            className: "text-muted",
            cell: (row) => row.applicants,
          },
          {
            id: "recruiter",
            header: "Recruiter",
            className: "text-muted",
            cell: (row) => row.recruiter,
          },
          {
            id: "status",
            header: "Status",
            cell: (row) => (
              <Pill tone={vacancyStatusTone[row.status]}>{row.status}</Pill>
            ),
          },
          {
            id: "actions",
            header: "Actions",
            className: "text-right",
            headerClassName: "text-right",
            cell: (row) => (
              <RowActionsMenu
                aria-label={`Actions for ${row.reference}`}
                widthClassName="w-52"
                items={actions(row)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

function PipelineTable({
  rows,
  empty,
  actions,
}: {
  rows: PipelineCandidate[];
  empty: boolean;
  actions: (row: PipelineCandidate) => RowActionItem[];
}) {
  if (empty) {
    return <EmptyList message="No pipeline records match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <DataTable
        stickyHeader
        caption="Recruitment pipeline"
        rows={rows}
        rowKey={(row) => row.id}
        tableClassName="min-w-[920px] whitespace-nowrap"
        rowClassName="transition hover:bg-surface"
        columns={[
          {
            id: "candidate",
            header: "Candidate",
            cell: (row) => (
              <div className="flex items-center gap-3">
                <Avatar initials={row.initials} accent={row.accent} />
                <div>
                  <p className="font-semibold text-navy">{row.candidateName}</p>
                  <p className="text-xs text-muted">
                    {row.clientCompany ?? "Internal"}
                  </p>
                </div>
              </div>
            ),
          },
          {
            id: "vacancy",
            header: "Vacancy",
            className: "text-navy",
            cell: (row) => row.vacancyTitle,
          },
          {
            id: "stage",
            header: "Stage",
            cell: (row) => (
              <Pill tone={stageTone[row.stage]}>{row.stage}</Pill>
            ),
          },
          {
            id: "source",
            header: "Source",
            className: "text-muted",
            cell: (row) => row.source,
          },
          {
            id: "score",
            header: "Score",
            className: "font-semibold text-navy",
            cell: (row) => (row.score != null ? row.score : "—"),
          },
          {
            id: "lastActivity",
            header: "Last activity",
            className: "text-muted",
            cell: (row) => row.lastActivityLabel,
          },
          {
            id: "actions",
            header: "Actions",
            className: "text-right",
            headerClassName: "text-right",
            cell: (row) => (
              <RowActionsMenu
                aria-label={`Actions for ${row.candidateName}`}
                widthClassName="w-52"
                items={actions(row)}
              />
            ),
          },
        ]}
      />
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
    <Modal
      size="lg"
      title={record.title}
      description={`${record.reference} · ${record.employmentType}`}
      onClose={onClose}
    >
      <Pill tone={vacancyStatusTone[record.status]}>{record.status}</Pill>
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
        {record.summary ? (
          <div className="rounded-xl border border-border bg-surface/60 px-3.5 py-2.5 sm:col-span-2">
            <dt className="text-xs font-medium text-muted">Summary</dt>
            <dd className="mt-1">
              <RichTextContent value={record.summary} />
            </dd>
          </div>
        ) : null}
        {record.requirements ? (
          <div className="rounded-xl border border-border bg-surface/60 px-3.5 py-2.5 sm:col-span-2">
            <dt className="text-xs font-medium text-muted">Requirements</dt>
            <dd className="mt-1">
              <RichTextContent value={record.requirements} />
            </dd>
          </div>
        ) : null}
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
    </Modal>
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
    <Modal
      size="lg"
      title={record.candidateName}
      description={`${record.vacancyTitle} · ${record.clientCompany ?? "Internal"}`}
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
        <Pill tone={stageTone[record.stage]}>{record.stage}</Pill>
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
    </Modal>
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
