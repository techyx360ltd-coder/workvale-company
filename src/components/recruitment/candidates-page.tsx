"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import { StatCard } from "@/components/ui/stat-card";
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
import { downloadCandidateCv, getCandidate } from "@/lib/api/recruitment";
import {
  StageChangeDialog,
  type StageChangeRequest,
} from "./stage-change-dialog";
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
  const candidateQuery = searchParams.get("candidate") ?? "";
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
  const [stageChange, setStageChange] = useState<
    (StageChangeRequest & { row: PipelineCandidate }) | null
  >(null);
  const [stageBusy, setStageBusy] = useState(false);

  useEffect(() => {
    if (vacancyQuery) setVacancyFilter(vacancyQuery);
  }, [vacancyQuery]);

  useEffect(() => {
    if (!candidateQuery) return;
    let cancelled = false;
    getCandidate(candidateQuery)
      .then((row) => {
        if (!cancelled) setDetail(mapPipelineCandidate(row));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [candidateQuery]);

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

  function advance(row: PipelineCandidate) {
    const next = nextPipelineStage(row.stage);
    if (!next) {
      toast.info("No further stage", `${row.candidateName} is already ${row.stage}.`);
      return;
    }
    setStageChange({ row, candidateName: row.candidateName, email: row.email, toStage: next });
  }

  function reject(row: PipelineCandidate) {
    setStageChange({
      row,
      candidateName: row.candidateName,
      email: row.email,
      toStage: "Rejected",
    });
  }

  async function applyStageChange(notifyCandidate: boolean) {
    if (!stageChange) return;
    const { row, toStage } = stageChange;
    setStageBusy(true);
    try {
      const updated = await updateCandidate(row.id, {
        stage: toApiPipelineStage(toStage),
        notifyCandidate,
      });
      toast.success(
        toStage === "Rejected" ? "Candidate rejected" : "Stage updated",
        updated.candidateNotified
          ? `${row.candidateName} moved to ${toStage} and was notified by email.`
          : `${row.candidateName} moved to ${toStage}.`,
      );
      setStageChange(null);
      await refresh();
      setDetail((current) =>
        current?.id === row.id ? mapPipelineCandidate(updated) : current,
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

  function exportCsv() {
    const header = [
      "Candidate",
      "Email",
      "Phone",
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
        row.email ?? "",
        row.phone ?? "",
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
    payload: CandidateDetailsPayload,
  ) {
    try {
      const updated = await updateCandidate(row.id, {
        email: payload.email,
        phone: payload.phone,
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
        onClick: () => advance(row),
      });
    }
    if (row.stage !== "Rejected" && row.stage !== "Hired") {
      items.push({
        label: "Reject",
        tone: "danger",
        separatorBefore: !nextPipelineStage(row.stage),
        onClick: () => reject(row),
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
              <DataTable
                stickyHeader
                caption="Candidates"
                rows={paged}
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
                          <p className="font-semibold text-navy">
                            {row.candidateName}
                          </p>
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
                        items={rowActions(row)}
                      />
                    ),
                  },
                ]}
              />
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
          onClose={() => {
            setDetail(null);
            if (candidateQuery) {
              const params = new URLSearchParams(searchParams.toString());
              params.delete("candidate");
              const query = params.toString();
              router.replace(query ? `/candidates?${query}` : "/candidates");
            }
          }}
          onAdvance={() => advance(detail)}
          onSave={(payload) => void saveDetails(detail, payload)}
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

type CandidateDetailsPayload = {
  email: string | null;
  phone: string | null;
  source: string;
  score: number | null;
  notes: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function CandidateDetailModal({
  record,
  onClose,
  onAdvance,
  onSave,
}: {
  record: PipelineCandidate;
  onClose: () => void;
  onAdvance: () => void;
  onSave: (payload: CandidateDetailsPayload) => void;
}) {
  const canAdvance = Boolean(nextPipelineStage(record.stage));
  const [email, setEmail] = useState(record.email ?? "");
  const [phone, setPhone] = useState(record.phone ?? "");
  const [source, setSource] = useState(record.source);
  const [score, setScore] = useState(
    record.score != null ? String(record.score) : "",
  );
  const [notes, setNotes] = useState(record.notes);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setEmail(record.email ?? "");
    setPhone(record.phone ?? "");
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
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      toast.error("Invalid email", "Enter a valid email address, or leave blank.");
      return;
    }
    onSave({
      email: email.trim() || null,
      phone: phone.trim() || null,
      source,
      score: parsed,
      notes,
    });
  }

  async function downloadCv() {
    setDownloading(true);
    try {
      await downloadCandidateCv(record.id, record.cv?.fileName || "cv");
    } catch (error) {
      toast.error(
        "Unable to download CV",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setDownloading(false);
    }
  }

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
          <p className="text-xs text-muted">{record.lastActivityLabel}</p>
        </div>
      </div>
      <div className="mt-4">
        <Pill tone={stageTone[record.stage]}>{record.stage}</Pill>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Vacancy" value={record.vacancyTitle} />
        <DetailTile
          label="Client / scope"
          value={record.clientCompany ?? "Internal"}
        />
        {record.coverLetter ? (
          <DetailTile label="Cover letter" value={record.coverLetter} multiline />
        ) : null}
      </dl>
      {record.cv ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              CV
            </p>
            <p className="truncate text-sm text-navy">
              {record.cv.fileName ?? "CV"}
              {record.cv.fileSize
                ? ` · ${(record.cv.fileSize / 1024 / 1024).toFixed(2)} MB`
                : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void downloadCv()}
            disabled={downloading}
            className="shrink-0 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            {downloading ? "Downloading…" : "Download"}
          </button>
        </div>
      ) : null}
      <div className="mt-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">
              Email
            </span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 w-full rounded-xl border border-border px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              placeholder="For stage update emails"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">
              Phone
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="h-11 w-full rounded-xl border border-border px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </label>
        </div>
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
      </div>
    </Modal>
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
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      toast.error("Invalid email", "Enter a valid email address, or leave blank.");
      return;
    }
    setSaving(true);
    try {
      await createCandidate({
        vacancyId,
        candidateName: candidateName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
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
    <Modal
      size="lg"
      title="Add candidate"
      description="Attach someone to a vacancy pipeline."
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
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">
              Email
            </span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 w-full rounded-xl border border-border px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              placeholder="Optional, for stage updates"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">
              Phone
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="h-11 w-full rounded-xl border border-border px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              placeholder="Optional"
            />
          </label>
        </div>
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
