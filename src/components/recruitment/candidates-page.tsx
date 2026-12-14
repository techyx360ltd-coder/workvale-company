"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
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
  createCandidate,
  deleteCandidate,
  listCandidates,
  listVacanciesApi,
  updateCandidate,
  type ApiCandidateClientFacet,
  type ApiCandidateSummary,
} from "@/lib/api";
import {
  candidateQuickTabs,
  candidateSourceOptions,
  pipelineStageOptions,
  type CandidateQuickTab,
  type JobVacancy,
  type PipelineCandidate,
  type PipelineStage,
} from "@/lib/demo-vacancies";
import { toast } from "@/lib/toast";
import {
  mapPipelineCandidate,
  mapVacancy,
  nextPipelineStage,
  toApiPipelineStage,
} from "@/lib/vacancy-map";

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

export function CandidatesPage() {
  return (
    <Suspense fallback={null}>
      <CandidatesPageInner />
    </Suspense>
  );
}

function CandidatesPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vacancyQuery = searchParams.get("vacancy") ?? "";
  const { openSidebar } = useDashboardShell();
  const [quickTab, setQuickTab] = useState<CandidateQuickTab>("all");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<PipelineStage | "all">("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [vacancyFilter, setVacancyFilter] = useState(vacancyQuery || "all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [rows, setRows] = useState<PipelineCandidate[]>([]);
  const [vacancies, setVacancies] = useState<JobVacancy[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const [clients, setClients] = useState<ApiCandidateClientFacet[]>([]);
  const [summary, setSummary] = useState<ApiCandidateSummary>({
    inPipeline: 0,
    screening: 0,
    offers: 0,
    hired: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchDebounced, setSearchDebounced] = useState("");
  const [detail, setDetail] = useState<PipelineCandidate | null>(null);
  const [compose, setCompose] = useState(false);

  useEffect(() => {
    if (vacancyQuery) setVacancyFilter(vacancyQuery);
  }, [vacancyQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchDebounced(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  async function refresh() {
    const [listRes, vacancyRes] = await Promise.all([
      listCandidates({
        tab: quickTab,
        stage:
          stageFilter === "all" ? undefined : toApiPipelineStage(stageFilter),
        source: sourceFilter === "all" ? undefined : sourceFilter,
        vacancyId: vacancyFilter === "all" ? undefined : vacancyFilter,
        clientId: clientCompany === "all" ? undefined : clientCompany,
        search: searchDebounced,
      }),
      listVacanciesApi(),
    ]);
    setRows(listRes.items.map(mapPipelineCandidate));
    setSources(listRes.sources);
    setClients(listRes.clients);
    setSummary(listRes.stats);
    setVacancies(vacancyRes.items.map(mapVacancy));
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load candidates",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh reads current filters
  }, [
    quickTab,
    stageFilter,
    sourceFilter,
    vacancyFilter,
    clientCompany,
    searchDebounced,
  ]);

  const vacancyOptions = useMemo(
    () =>
      vacancies.map((row) => ({
        value: row.id,
        label: `${row.title} · ${row.reference}`,
      })),
    [vacancies],
  );

  const filtered = rows;

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const localStats = summary;

  useEffect(() => {
    setPage(1);
  }, [
    quickTab,
    search,
    stageFilter,
    sourceFilter,
    vacancyFilter,
    clientCompany,
    pageSize,
  ]);

  async function advance(row: PipelineCandidate) {
    const next = nextPipelineStage(row.stage);
    if (!next) {
      toast.info("No further stage", `${row.candidateName} is already ${row.stage}.`);
      return;
    }
    try {
      await updateCandidate(row.id, {
        stage: toApiPipelineStage(next),
      });
      toast.success("Stage updated", `${row.candidateName} moved to ${next}.`);
      await refresh();
      setDetail((current) =>
        current?.id === row.id ? { ...current, stage: next } : current,
      );
    } catch (error) {
      toast.error(
        "Unable to update stage",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function reject(row: PipelineCandidate) {
    try {
      await updateCandidate(row.id, { stage: "rejected" });
      toast.success("Candidate rejected", row.candidateName);
      await refresh();
      setDetail((current) =>
        current?.id === row.id ? { ...current, stage: "Rejected" } : current,
      );
    } catch (error) {
      toast.error(
        "Unable to reject",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function exportCsv() {
    const header = [
      "Candidate",
      "Vacancy",
      "Client",
      "Stage",
      "Source",
      "Score",
      "Last activity",
    ];
    const lines = filtered.map((row) =>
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
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "candidates.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export ready", "Your CSV download has started.");
  }

  async function saveDetails(
    row: PipelineCandidate,
    payload: { source: string; score: number | null; notes: string },
  ) {
    try {
      const updated = await updateCandidate(row.id, {
        source: payload.source,
        score: payload.score,
        notes: payload.notes,
      });
      toast.success("Candidate updated", row.candidateName);
      await refresh();
      setDetail(mapPipelineCandidate(updated));
    } catch (error) {
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function remove(row: PipelineCandidate) {
    try {
      await deleteCandidate(row.id);
      toast.success("Candidate removed", row.candidateName);
      setDetail((current) => (current?.id === row.id ? null : current));
      await refresh();
    } catch (error) {
      toast.error(
        "Unable to remove",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function rowActions(row: PipelineCandidate): RowActionItem[] {
    const items: RowActionItem[] = [
      { label: "View details", onClick: () => setDetail(row) },
      {
        label: "Open vacancy",
        onClick: () =>
          router.push(
            `/job-vacancies/${encodeURIComponent(row.vacancyId)}/edit`,
          ),
      },
    ];
    if (nextPipelineStage(row.stage)) {
      items.push({
        label: "Advance stage",
        separatorBefore: true,
        onClick: () => void advance(row),
      });
    }
    if (row.stage !== "Rejected" && row.stage !== "Hired") {
      items.push({
        label: "Reject",
        tone: "danger",
        separatorBefore: !nextPipelineStage(row.stage),
        onClick: () => void reject(row),
      });
    }
    items.push({
      label: "Remove",
      tone: "danger",
      separatorBefore: true,
      onClick: () => void remove(row),
    });
    return items;
  }

  return (
    <>
      <Topbar
        breadcrumb="Recruitment / Candidates"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Candidates
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Everyone in hiring pipelines for client sites and internal roles.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            <Link
              href="/job-vacancies"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Vacancies
            </Link>
            <button
              type="button"
              onClick={() => setCompose(true)}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Add candidate
            </button>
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
            label="In pipeline"
            value={String(localStats.inPipeline)}
            hint="Not hired or rejected"
            tone="muted"
          />
          <StatCard
            label="Screening / interview"
            value={String(localStats.screening)}
            hint="Active reviews"
            tone="warning"
          />
          <StatCard
            label="Offers"
            value={String(localStats.offers)}
            hint="Awaiting start"
            tone="muted"
          />
          <StatCard
            label="Hired"
            value={String(localStats.hired)}
            hint="Ready to onboard"
            tone="success"
          />
        </div>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-5">
            {candidateQuickTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setQuickTab(item.id)}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold ${
                  quickTab === item.id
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
                placeholder="Search name, vacancy, or source"
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                label="Source"
                value={sourceFilter}
                onChange={setSourceFilter}
                options={[
                  { value: "all", label: "All sources" },
                  ...sources.map((name) => ({ value: name, label: name })),
                ]}
              />
              <CustomSelect
                label="Vacancy"
                value={vacancyFilter}
                onChange={(value) => {
                  setVacancyFilter(value);
                  const params = new URLSearchParams(searchParams.toString());
                  if (value === "all") params.delete("vacancy");
                  else params.set("vacancy", value);
                  const query = params.toString();
                  router.replace(query ? `/candidates?${query}` : "/candidates");
                }}
                options={[
                  { value: "all", label: "All vacancies" },
                  ...vacancyOptions,
                ]}
              />
              <CustomSelect
                label="Client / scope"
                value={clientCompany}
                onChange={setClientCompany}
                options={[
                  { value: "all", label: "All scopes" },
                  { value: "internal", label: "Internal only" },
                  ...clients
                    .filter((item) => item.id)
                    .map((item) => ({
                      value: item.id as string,
                      label: item.name,
                    })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-muted">Loading candidates…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-muted">
                No candidates match your filters.
              </p>
            </div>
          ) : (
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
                  {paged.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setDetail(row)}
                      className="cursor-pointer border-t border-border transition hover:bg-surface"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar initials={row.initials} accent={row.accent} />
                          <div>
                            <p className="font-semibold text-navy">
                              {row.candidateName}
                            </p>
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
                      <td className="px-5 py-3.5 text-muted">
                        {row.lastActivityLabel}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <RowActionsMenu
                          aria-label={`Actions for ${row.candidateName}`}
                          widthClassName="w-52"
                          items={rowActions(row)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && filtered.length > 0 ? (
            <TablePagination
              page={page}
              pageSize={pageSize}
              totalItems={filtered.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              itemLabel="candidates"
            />
          ) : null}
        </section>
      </div>

      {detail ? (
        <CandidateDetailModal
          record={detail}
          onClose={() => setDetail(null)}
          onAdvance={() => void advance(detail)}
          onReject={() => void reject(detail)}
          onRemove={() => void remove(detail)}
          onSave={(payload) => void saveDetails(detail, payload)}
        />
      ) : null}
      {compose ? (
        <AddCandidateModal
          vacancies={vacancies}
          defaultVacancyId={vacancyFilter !== "all" ? vacancyFilter : undefined}
          onClose={() => setCompose(false)}
          onCreated={async () => {
            await refresh();
            setCompose(false);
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

function CandidateDetailModal({
  record,
  onClose,
  onAdvance,
  onReject,
  onRemove,
  onSave,
}: {
  record: PipelineCandidate;
  onClose: () => void;
  onAdvance: () => void;
  onReject: () => void;
  onRemove: () => void;
  onSave: (payload: {
    source: string;
    score: number | null;
    notes: string;
  }) => void;
}) {
  const canAdvance = Boolean(nextPipelineStage(record.stage));
  const canReject =
    record.stage !== "Rejected" && record.stage !== "Hired";
  const [source, setSource] = useState(record.source);
  const [score, setScore] = useState(
    record.score != null ? String(record.score) : "",
  );
  const [notes, setNotes] = useState(record.notes);

  useEffect(() => {
    setSource(record.source);
    setScore(record.score != null ? String(record.score) : "");
    setNotes(record.notes);
  }, [record]);

  function submit() {
    const trimmed = score.trim();
    const parsed = trimmed === "" ? null : Number.parseInt(trimmed, 10);
    if (parsed != null && (Number.isNaN(parsed) || parsed < 0 || parsed > 100)) {
      toast.error("Invalid score", "Use a number from 0 to 100, or leave blank.");
      return;
    }
    onSave({ source, score: parsed, notes });
  }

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
          <p className="text-xs text-muted">{record.lastActivityLabel}</p>
        </div>
      </div>
      <div className="mt-4">
        <StagePill stage={record.stage} />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Vacancy" value={record.vacancyTitle} />
        <DetailTile
          label="Client / scope"
          value={record.clientCompany ?? "Internal"}
        />
      </dl>
      <div className="mt-4 space-y-3">
        <CustomSelect
          label="Source"
          value={source}
          onChange={setSource}
          options={candidateSourceOptions.map((option) => ({
            value: option,
            label: option,
          }))}
        />
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Score
          </span>
          <input
            type="number"
            min={0}
            max={100}
            value={score}
            onChange={(event) => setScore(event.target.value)}
            className="h-11 w-full rounded-xl border border-border px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            placeholder="0–100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Notes
          </span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            className="w-full rounded-xl border border-border px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </label>
      </div>
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={submit}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Save changes
        </button>
        {canAdvance ? (
          <button
            type="button"
            onClick={onAdvance}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Advance to {nextPipelineStage(record.stage)}
          </button>
        ) : null}
        {canReject ? (
          <button
            type="button"
            onClick={onReject}
            className="rounded-xl border border-danger/30 px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee]"
          >
            Reject
          </button>
        ) : null}
        <button
          type="button"
          onClick={onRemove}
          className="rounded-xl border border-danger/30 px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee]"
        >
          Remove
        </button>
        <Link
          href={`/job-vacancies/${encodeURIComponent(record.vacancyId)}/edit`}
          className="rounded-xl border border-border px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-surface"
        >
          Open vacancy
        </Link>
      </div>
    </ModalShell>
  );
}

function AddCandidateModal({
  vacancies,
  defaultVacancyId,
  onClose,
  onCreated,
}: {
  vacancies: JobVacancy[];
  defaultVacancyId?: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [vacancyId, setVacancyId] = useState(
    defaultVacancyId && vacancies.some((row) => row.id === defaultVacancyId)
      ? defaultVacancyId
      : (vacancies[0]?.id ?? ""),
  );
  const [candidateName, setCandidateName] = useState("");
  const [source, setSource] = useState("Direct");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!vacancyId || candidateName.trim().length < 2) {
      toast.error(
        "Missing details",
        "Choose a vacancy and enter a candidate name.",
      );
      return;
    }
    setSaving(true);
    try {
      await createCandidate({
        vacancyId,
        candidateName: candidateName.trim(),
        source: source.trim() || "Direct",
        notes: notes.trim() || undefined,
      });
      toast.success("Candidate added", "They now appear in the list.");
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
        <CustomSelect
          label="Vacancy"
          value={vacancyId}
          onChange={setVacancyId}
          options={vacancies.map((row) => ({
            value: row.id,
            label: `${row.title} · ${row.reference}`,
          }))}
        />
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Candidate name <span className="text-danger">*</span>
          </span>
          <input
            value={candidateName}
            onChange={(event) => setCandidateName(event.target.value)}
            className="h-11 w-full rounded-xl border border-border px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            placeholder="Full name"
          />
        </label>
        <CustomSelect
          label="Source"
          value={source}
          onChange={setSource}
          options={candidateSourceOptions.map((option) => ({
            value: option,
            label: option,
          }))}
        />
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Notes
          </span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            className="w-full rounded-xl border border-border px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </label>
        <button
          type="button"
          disabled={saving || vacancies.length === 0}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Adding…" : "Add to pipeline"}
        </button>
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
