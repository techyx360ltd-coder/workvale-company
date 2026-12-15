"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
  applyAiDraft,
  askAiAssistant,
  generateAiDraft,
  listAiDrafts,
  listAiMatches,
  runAiScoring,
  updateAiDraft,
  type ApiAiDraft,
  type ApiAiDraftKind,
  type ApiAiFit,
  type ApiAiMatch,
  type ApiAiVacancyOption,
} from "@/lib/api";
import {
  CompanyCriteriaModal,
  VacancyCriteriaModal,
} from "@/components/recruitment/ai-criteria-modals";
import {
  aiRecruitmentTabs,
  assistantPrompts,
  openingAssistantMessage,
  type AiRecruitmentTab,
  type AssistantMessage,
} from "@/lib/demo-ai-recruitment";
import { toast } from "@/lib/toast";

const draftKindOptions: { value: ApiAiDraftKind; label: string }[] = [
  { value: "job_description", label: "Job description" },
  { value: "interview_kit", label: "Interview kit" },
  { value: "offer_outline", label: "Offer outline" },
  { value: "screening_note", label: "Screening note" },
];

function FitPill({ fit }: { fit: ApiAiFit }) {
  const styles: Record<ApiAiFit, string> = {
    strong: "bg-primary-soft text-primary",
    review: "bg-[#fff4e5] text-warning",
    low: "bg-[#fdecee] text-danger",
  };
  const labels: Record<ApiAiFit, string> = {
    strong: "Strong",
    review: "Review",
    low: "Low",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[fit]}`}
    >
      {labels[fit]}
    </span>
  );
}

function DraftStatusPill({ status }: { status: ApiAiDraft["status"] }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        status === "ready"
          ? "bg-primary-soft text-primary"
          : "bg-[#fff4e5] text-warning"
      }`}
    >
      {status === "ready" ? "Ready" : "Needs review"}
    </span>
  );
}

function Avatar({ initials, accent }: { initials: string; accent: string }) {
  return (
    <span
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
      style={{ backgroundColor: accent }}
    >
      {initials}
    </span>
  );
}

export function AiRecruitmentPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<AiRecruitmentTab>("shortlist");
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState("");
  const [vacancyFocus, setVacancyFocus] = useState("all");
  const [fitFilter, setFitFilter] = useState<ApiAiFit | "all">("all");
  const [kindFilter, setKindFilter] = useState<ApiAiDraftKind | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [matches, setMatches] = useState<ApiAiMatch[]>([]);
  const [drafts, setDrafts] = useState<ApiAiDraft[]>([]);
  const [vacancies, setVacancies] = useState<ApiAiVacancyOption[]>([]);
  const [stats, setStats] = useState({
    roles: 0,
    strong: 0,
    review: 0,
    ready: 0,
  });
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    openingAssistantMessage,
  ]);
  const [prompt, setPrompt] = useState("");
  const [detail, setDetail] = useState<ApiAiMatch | null>(null);
  const [preview, setPreview] = useState<ApiAiDraft | null>(null);
  const [compose, setCompose] = useState(false);
  const [companyCriteriaOpen, setCompanyCriteriaOpen] = useState(false);
  const [vacancyCriteriaOpen, setVacancyCriteriaOpen] = useState(false);
  const [pinned, setPinned] = useState<string[]>([]);

  const refresh = useCallback(async (vacancyId?: string) => {
    const focus = vacancyId === undefined ? undefined : vacancyId || undefined;
    const id = vacancyFocus !== "all" ? vacancyFocus : focus;
    const [matchRes, draftRes] = await Promise.all([
      listAiMatches(id === "all" || !id ? undefined : id),
      listAiDrafts(
        id && id !== "all" ? { vacancyId: id } : undefined,
      ),
    ]);
    setMatches(matchRes.items);
    setVacancies(matchRes.vacancies);
    setDrafts(draftRes.items);
    setStats({
      roles: matchRes.stats.roles,
      strong: matchRes.stats.strong,
      review: matchRes.stats.review,
      ready: draftRes.stats.ready,
    });
  }, [vacancyFocus]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load assistant",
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
  }, [refresh]);

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matches.filter((row) => {
      if (fitFilter !== "all" && row.fit !== fitFilter) return false;
      if (!q) return true;
      return (
        row.candidateName.toLowerCase().includes(q) ||
        row.vacancyTitle.toLowerCase().includes(q) ||
        row.reason.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [matches, search, fitFilter]);

  const filteredDrafts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drafts.filter((row) => {
      if (kindFilter !== "all" && row.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.kindLabel.toLowerCase().includes(q) ||
        row.vacancyTitle.toLowerCase().includes(q)
      );
    });
  }, [drafts, search, kindFilter]);

  const list = tab === "drafts" ? filteredDrafts : filteredMatches;
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return list.slice(start, start + pageSize);
  }, [list, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [tab, search, vacancyFocus, fitFilter, kindFilter, pageSize]);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!moreRef.current?.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMoreOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function exportCsv() {
    const header = [
      "Candidate",
      "Vacancy",
      "Client",
      "Stage",
      "Fit",
      "Score",
      "Reason",
    ];
    const lines = filteredMatches.map((row) =>
      [
        row.candidateName,
        row.vacancyTitle,
        row.clientCompany ?? "Internal",
        row.stageLabel,
        row.fitLabel,
        String(row.score),
        row.reason,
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
    link.download = "ai-shortlist.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export ready", "Your shortlist CSV download has started.");
  }

  async function handleScore() {
    setScoring(true);
    try {
      const result = await runAiScoring(
        vacancyFocus !== "all" ? vacancyFocus : undefined,
      );
      setMatches(result.items);
      setVacancies(result.vacancies);
      setStats((prev) => ({
        ...prev,
        roles: result.stats.roles,
        strong: result.stats.strong,
        review: result.stats.review,
      }));
      toast.success(
        "Scoring complete",
        `${result.scored} candidate${result.scored === 1 ? "" : "s"} updated.`,
      );
    } catch (error) {
      toast.error(
        "Scoring failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setScoring(false);
    }
  }

  async function ask(text: string, candidateId?: string) {
    const trimmed = text.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    const stamp = Date.now();
    setMessages((current) => [
      ...current,
      { id: `u-${stamp}`, role: "user", text: trimmed },
    ]);
    setPrompt("");
    setTab("assistant");
    try {
      const result = await askAiAssistant({
        prompt: trimmed,
        vacancyId: vacancyFocus !== "all" ? vacancyFocus : undefined,
        candidateId,
      });
      setMessages((current) => [
        ...current,
        { id: `a-${stamp}`, role: "assistant", text: result.text },
      ]);
      if (result.draft) {
        setDrafts((current) => [result.draft!, ...current]);
        setStats((prev) => ({
          ...prev,
          ready:
            result.draft!.status === "ready" ? prev.ready + 1 : prev.ready,
        }));
        toast.success("Draft saved", "Open the Drafts tab to review it.");
      }
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `a-${stamp}`,
          role: "assistant",
          text:
            error instanceof Error
              ? error.message
              : "I could not answer that just now.",
        },
      ]);
    } finally {
      setAsking(false);
    }
  }

  function pin(row: ApiAiMatch) {
    setPinned((current) =>
      current.includes(row.id)
        ? current.filter((id) => id !== row.id)
        : [...current, row.id],
    );
    toast.success(
      pinned.includes(row.id) ? "Removed from shortlist" : "Added to shortlist",
      row.candidateName,
    );
  }

  async function markDraft(row: ApiAiDraft) {
    try {
      const updated = await updateAiDraft(row.id, { status: "ready" });
      setDrafts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setPreview((current) =>
        current?.id === updated.id ? updated : current,
      );
      setStats((prev) => ({ ...prev, ready: prev.ready + 1 }));
      toast.success("Draft marked ready", row.title);
    } catch (error) {
      toast.error(
        "Unable to update draft",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function copyDraft(row: ApiAiDraft) {
    try {
      await navigator.clipboard.writeText(row.body);
      toast.success("Copied", row.title);
    } catch {
      toast.info("Copy unavailable", "Select the draft text from the preview.");
    }
  }

  async function applyDraft(row: ApiAiDraft) {
    try {
      const result = await applyAiDraft(row.id);
      setDrafts((current) =>
        current.map((item) =>
          item.id === result.draft.id ? result.draft : item,
        ),
      );
      setPreview((current) =>
        current?.id === result.draft.id ? result.draft : current,
      );
      toast.success(
        result.applied === "vacancy"
          ? "Applied to vacancy"
          : "Added to candidate notes",
        row.title,
      );
    } catch (error) {
      toast.error(
        "Unable to apply draft",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function matchActions(row: ApiAiMatch): RowActionItem[] {
    return [
      { label: "View reasoning", onClick: () => setDetail(row) },
      {
        label: pinned.includes(row.id)
          ? "Remove from shortlist"
          : "Add to shortlist",
        onClick: () => pin(row),
      },
      {
        label: "Interview questions",
        separatorBefore: true,
        onClick: () =>
          void ask(
            `Write five interview questions for ${row.candidateName}`,
            row.id,
          ),
      },
      {
        label: "Screening note",
        onClick: () =>
          void ask(`Draft a screening note for ${row.candidateName}`, row.id),
      },
    ];
  }

  function draftActions(row: ApiAiDraft): RowActionItem[] {
    const items: RowActionItem[] = [
      { label: "Preview", onClick: () => setPreview(row) },
      { label: "Copy", onClick: () => void copyDraft(row) },
    ];
    if (
      row.kind === "job_description" ||
      row.kind === "screening_note" ||
      row.kind === "offer_outline"
    ) {
      items.push({
        label:
          row.kind === "job_description"
            ? "Apply to vacancy"
            : "Add to candidate notes",
        separatorBefore: true,
        onClick: () => void applyDraft(row),
      });
    }
    if (row.status !== "ready") {
      items.push({
        label: "Mark ready",
        separatorBefore: true,
        onClick: () => void markDraft(row),
      });
    }
    return items;
  }

  const focusLabel =
    vacancyFocus === "all"
      ? "All open roles"
      : vacancies.find((v) => v.id === vacancyFocus)?.title ?? "Selected role";

  return (
    <>
      <Topbar
        breadcrumb="Recruitment / AI Recruitment Assistant"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              AI Recruitment Assistant
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Rank pipeline candidates, draft role text, and prepare interview
              kits for client sites and internal seats.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={scoring}
              onClick={() => void handleScore()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {scoring ? "Scoring…" : "Run scoring"}
            </button>
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                More
              </button>
              {moreOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-xl border border-border bg-white py-1 shadow-[0_12px_30px_rgba(5,28,61,0.12)]"
                >
                  <MoreItem
                    label="New draft"
                    onClick={() => {
                      setMoreOpen(false);
                      setCompose(true);
                    }}
                  />
                  <MoreItem
                    label="Export shortlist"
                    onClick={() => {
                      setMoreOpen(false);
                      exportCsv();
                    }}
                  />
                  <div className="my-1 border-t border-border" />
                  <MoreItem
                    label="Company criteria"
                    onClick={() => {
                      setMoreOpen(false);
                      setCompanyCriteriaOpen(true);
                    }}
                  />
                  <MoreItem
                    label="Vacancy criteria"
                    disabled={vacancyFocus === "all"}
                    onClick={() => {
                      if (vacancyFocus === "all") {
                        toast.info(
                          "Select a vacancy",
                          "Choose a vacancy in the filters, then open Vacancy criteria.",
                        );
                        return;
                      }
                      setMoreOpen(false);
                      setVacancyCriteriaOpen(true);
                    }}
                  />
                  <div className="my-1 border-t border-border" />
                  <MoreItem
                    label="Vacancies"
                    onClick={() => {
                      setMoreOpen(false);
                      router.push("/job-vacancies");
                    }}
                  />
                  <MoreItem
                    label="Candidates"
                    onClick={() => {
                      setMoreOpen(false);
                      router.push("/candidates");
                    }}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Roles scored"
            value={String(stats.roles)}
            hint="Open vacancies in scope"
            tone="muted"
          />
          <StatCard
            label="Strong matches"
            value={String(stats.strong)}
            hint="Fit is strong, not yet hired"
            tone="success"
          />
          <StatCard
            label="Needs a decision"
            value={String(stats.review)}
            hint="Review before advancing"
            tone="warning"
          />
          <StatCard
            label="Drafts ready"
            value={String(stats.ready)}
            hint="Job text and interview kits"
            tone="muted"
          />
        </div>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-5">
            {aiRecruitmentTabs.map((item) => (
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

          {tab === "assistant" ? (
            <AssistantPanel
              messages={messages}
              prompt={prompt}
              focusLabel={focusLabel}
              vacancyFocus={vacancyFocus}
              vacancies={vacancies}
              asking={asking}
              onVacancyChange={setVacancyFocus}
              onPromptChange={setPrompt}
              onAsk={(text) => void ask(text)}
            />
          ) : (
            <>
              <div className="space-y-3 border-b border-border px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="relative block min-w-0 flex-1">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder={
                        tab === "drafts"
                          ? "Search drafts"
                          : "Search candidate, vacancy, or reason"
                      }
                      className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                    />
                  </label>
                  {tab === "drafts" ? (
                    <button
                      type="button"
                      onClick={() => setCompose(true)}
                      className="shrink-0 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                    >
                      New draft
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={exportCsv}
                      className="shrink-0 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                    >
                      Export
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <CustomSelect
                    label="Vacancy"
                    value={vacancyFocus}
                    onChange={setVacancyFocus}
                    options={[
                      { value: "all", label: "All vacancies" },
                      ...vacancies.map((row) => ({
                        value: row.id,
                        label: row.clientCompany
                          ? `${row.title} · ${row.clientCompany}`
                          : row.title,
                      })),
                    ]}
                  />
                  {tab === "drafts" ? (
                    <CustomSelect
                      label="Kind"
                      value={kindFilter}
                      onChange={(value) =>
                        setKindFilter(value as ApiAiDraftKind | "all")
                      }
                      options={[
                        { value: "all", label: "All kinds" },
                        ...draftKindOptions,
                      ]}
                    />
                  ) : (
                    <CustomSelect
                      label="Fit"
                      value={fitFilter}
                      onChange={(value) =>
                        setFitFilter(value as ApiAiFit | "all")
                      }
                      options={[
                        { value: "all", label: "All fits" },
                        { value: "strong", label: "Strong" },
                        { value: "review", label: "Review" },
                        { value: "low", label: "Low" },
                      ]}
                    />
                  )}
                </div>
              </div>

              {loading ? (
                <div className="px-5 py-12 text-center text-sm text-muted">
                  Loading…
                </div>
              ) : list.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-muted">
                    {tab === "drafts"
                      ? "No drafts yet. Use New draft or ask the assistant."
                      : "No candidates in open vacancies. Add people on a vacancy, then run scoring."}
                  </p>
                </div>
              ) : tab === "drafts" ? (
                <DraftTable
                  rows={paged as ApiAiDraft[]}
                  actions={draftActions}
                  onOpen={setPreview}
                />
              ) : (
                <MatchTable
                  rows={paged as ApiAiMatch[]}
                  pinned={pinned}
                  actions={matchActions}
                  onOpen={setDetail}
                />
              )}

              {list.length > 0 ? (
                <TablePagination
                  page={page}
                  pageSize={pageSize}
                  totalItems={list.length}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                  itemLabel={tab === "drafts" ? "drafts" : "matches"}
                />
              ) : null}
            </>
          )}
        </section>
      </div>

      {detail ? (
        <MatchDetailModal
          record={detail}
          pinned={pinned.includes(detail.id)}
          onClose={() => setDetail(null)}
          onPin={() => pin(detail)}
          onQuestions={() =>
            void ask(
              `Write five interview questions for ${detail.candidateName}`,
              detail.id,
            )
          }
        />
      ) : null}
      {preview ? (
        <DraftPreviewModal
          record={preview}
          onClose={() => setPreview(null)}
          onCopy={() => void copyDraft(preview)}
          onReady={() => void markDraft(preview)}
          onApply={() => void applyDraft(preview)}
        />
      ) : null}
      {compose ? (
        <GenerateDraftModal
          vacancies={vacancies}
          matches={matches}
          vacancyFocus={vacancyFocus}
          onClose={() => setCompose(false)}
          onCreated={async (draft) => {
            setCompose(false);
            setDrafts((current) => [draft, ...current]);
            setTab("drafts");
            setPreview(draft);
            toast.success("Draft created", draft.title);
          }}
        />
      ) : null}
      {companyCriteriaOpen ? (
        <CompanyCriteriaModal
          onClose={() => setCompanyCriteriaOpen(false)}
          onSaved={() =>
            toast.info(
              "Re-run scoring",
              "Company defaults changed — run scoring to refresh matches.",
            )
          }
        />
      ) : null}
      {vacancyCriteriaOpen && vacancyFocus !== "all" ? (
        <VacancyCriteriaModal
          vacancyId={vacancyFocus}
          onClose={() => setVacancyCriteriaOpen(false)}
          onSaved={() =>
            toast.info(
              "Re-run scoring",
              "Vacancy overrides changed — run scoring to refresh matches.",
            )
          }
        />
      ) : null}
    </>
  );
}

function MatchTable({
  rows,
  pinned,
  actions,
  onOpen,
}: {
  rows: ApiAiMatch[];
  pinned: string[];
  actions: (row: ApiAiMatch) => RowActionItem[];
  onOpen: (row: ApiAiMatch) => void;
}) {
  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[920px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Candidate</th>
            <th className="px-5 py-3 font-medium">Vacancy</th>
            <th className="px-5 py-3 font-medium">Fit</th>
            <th className="px-5 py-3 font-medium">Score</th>
            <th className="px-5 py-3 font-medium">Why</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onOpen(row)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar initials={row.initials} accent={row.accent} />
                  <div>
                    <p className="font-semibold text-navy">
                      {row.candidateName}
                      {pinned.includes(row.id) ? (
                        <span className="ml-2 text-xs font-semibold text-primary">
                          Shortlisted
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted">{row.stageLabel}</p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-3.5">
                <p className="text-navy">{row.vacancyTitle}</p>
                <p className="text-xs text-muted">
                  {row.clientCompany ?? "Internal"}
                </p>
              </td>
              <td className="px-5 py-3.5">
                <FitPill fit={row.fit} />
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">{row.score}</td>
              <td className="max-w-xs px-5 py-3.5 whitespace-normal text-muted">
                {row.reason}
              </td>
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

function DraftTable({
  rows,
  actions,
  onOpen,
}: {
  rows: ApiAiDraft[];
  actions: (row: ApiAiDraft) => RowActionItem[];
  onOpen: (row: ApiAiDraft) => void;
}) {
  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[760px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Draft</th>
            <th className="px-5 py-3 font-medium">Kind</th>
            <th className="px-5 py-3 font-medium">Vacancy</th>
            <th className="px-5 py-3 font-medium">Updated</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onOpen(row)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5 font-semibold text-navy">{row.title}</td>
              <td className="px-5 py-3.5 text-muted">{row.kindLabel}</td>
              <td className="px-5 py-3.5 text-navy">{row.vacancyTitle}</td>
              <td className="px-5 py-3.5 text-muted">{row.updatedLabel}</td>
              <td className="px-5 py-3.5">
                <DraftStatusPill status={row.status} />
              </td>
              <td
                className="px-5 py-3.5 text-right"
                onClick={(event) => event.stopPropagation()}
              >
                <RowActionsMenu
                  aria-label={`Actions for ${row.title}`}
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

function AssistantPanel({
  messages,
  prompt,
  focusLabel,
  vacancyFocus,
  vacancies,
  asking,
  onVacancyChange,
  onPromptChange,
  onAsk,
}: {
  messages: AssistantMessage[];
  prompt: string;
  focusLabel: string;
  vacancyFocus: string;
  vacancies: ApiAiVacancyOption[];
  asking: boolean;
  onVacancyChange: (value: string) => void;
  onPromptChange: (value: string) => void;
  onAsk: (text: string) => void;
}) {
  return (
    <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="flex min-h-[28rem] flex-col border-border lg:border-r">
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-5">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[40rem] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                message.role === "user"
                  ? "ml-auto bg-navy text-white"
                  : "bg-surface text-navy"
              }`}
            >
              {message.text}
            </div>
          ))}
          {asking ? (
            <div className="max-w-[40rem] rounded-2xl bg-surface px-4 py-3 text-sm text-muted">
              Thinking…
            </div>
          ) : null}
        </div>
        <div className="border-t border-border px-4 py-4 sm:px-5">
          <div className="mb-3 flex flex-wrap gap-2">
            {assistantPrompts.map((item) => (
              <button
                key={item}
                type="button"
                disabled={asking}
                onClick={() => onAsk(item)}
                className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                {item}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onAsk(prompt);
            }}
          >
            <input
              value={prompt}
              onChange={(event) => onPromptChange(event.target.value)}
              placeholder={`Ask about ${focusLabel.toLowerCase()}`}
              className="h-11 min-w-0 flex-1 rounded-xl border border-border px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <button
              type="submit"
              disabled={asking}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              Ask
            </button>
          </form>
        </div>
      </div>
      <aside className="space-y-4 bg-surface/40 px-4 py-5 sm:px-5">
        <CustomSelect
          label="Focus role"
          value={vacancyFocus}
          onChange={onVacancyChange}
          options={[
            { value: "all", label: "All vacancies" },
            ...vacancies.map((row) => ({
              value: row.id,
              label: row.clientCompany
                ? `${row.title} · ${row.clientCompany}`
                : row.title,
            })),
          ]}
        />
        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Using
          </p>
          <p className="mt-2 text-sm font-semibold text-navy">{focusLabel}</p>
          <p className="mt-2 text-sm text-muted">
            Replies use your live open vacancies and pipeline. Run scoring to
            refresh and save fit scores on candidates.
          </p>
        </div>
      </aside>
    </div>
  );
}

function MoreItem({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full px-3.5 py-2.5 text-left text-sm font-medium ${
        disabled
          ? "cursor-not-allowed text-muted/60"
          : "text-navy hover:bg-surface"
      }`}
    >
      {label}
    </button>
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
  tone: "success" | "warning" | "muted";
}) {
  const hintClass =
    tone === "success"
      ? "text-primary"
      : tone === "warning"
        ? "text-warning"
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

function MatchDetailModal({
  record,
  pinned,
  onClose,
  onPin,
  onQuestions,
}: {
  record: ApiAiMatch;
  pinned: boolean;
  onClose: () => void;
  onPin: () => void;
  onQuestions: () => void;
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
          <p className="font-semibold text-navy">
            Score {record.score} · {record.stageLabel}
          </p>
          <div className="mt-1">
            <FitPill fit={record.fit} />
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm text-navy">{record.reason}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <BulletList title="Strengths" items={record.strengths} />
        <BulletList title="Gaps" items={record.gaps} />
      </div>
      <div className="mt-3">
        <BulletList title="Suggested questions" items={record.questions} />
      </div>
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onPin}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          {pinned ? "Remove from shortlist" : "Add to shortlist"}
        </button>
        <button
          type="button"
          onClick={onQuestions}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Draft interview questions
        </button>
        <Link
          href="/candidates"
          className="rounded-xl border border-border px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-surface"
        >
          Open candidates
        </Link>
      </div>
    </ModalShell>
  );
}

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-border bg-surface/50 px-3 py-3">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
        {title}
      </p>
      <ul className="mt-2 space-y-1.5 text-sm text-navy">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function DraftPreviewModal({
  record,
  onClose,
  onCopy,
  onReady,
  onApply,
}: {
  record: ApiAiDraft;
  onClose: () => void;
  onCopy: () => void;
  onReady: () => void;
  onApply: () => void;
}) {
  const canApply =
    record.kind === "job_description" ||
    record.kind === "screening_note" ||
    record.kind === "offer_outline";
  return (
    <ModalShell
      title={record.title}
      subtitle={`${record.kindLabel} · ${record.vacancyTitle}`}
      onClose={onClose}
    >
      <DraftStatusPill status={record.status} />
      <p className="mt-4 text-sm whitespace-pre-wrap text-navy">{record.body}</p>
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onCopy}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Copy
        </button>
        {canApply ? (
          <button
            type="button"
            onClick={onApply}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            {record.kind === "job_description"
              ? "Apply to vacancy"
              : "Add to candidate notes"}
          </button>
        ) : null}
        {record.status !== "ready" ? (
          <button
            type="button"
            onClick={onReady}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Mark ready
          </button>
        ) : null}
      </div>
    </ModalShell>
  );
}

function GenerateDraftModal({
  vacancies,
  matches,
  vacancyFocus,
  onClose,
  onCreated,
}: {
  vacancies: ApiAiVacancyOption[];
  matches: ApiAiMatch[];
  vacancyFocus: string;
  onClose: () => void;
  onCreated: (draft: ApiAiDraft) => Promise<void>;
}) {
  const [kind, setKind] = useState<ApiAiDraftKind>("job_description");
  const [vacancyId, setVacancyId] = useState(
    vacancyFocus !== "all" ? vacancyFocus : vacancies[0]?.id ?? "",
  );
  const [candidateId, setCandidateId] = useState("");
  const [saving, setSaving] = useState(false);

  const candidates = matches.filter((row) => row.vacancyId === vacancyId);
  const needsCandidate =
    kind === "offer_outline" || kind === "screening_note";

  async function submit() {
    if (!vacancyId) {
      toast.error("Pick a vacancy", "Choose which role this draft is for.");
      return;
    }
    if (needsCandidate && !candidateId) {
      toast.error("Pick a candidate", "This draft kind needs a person.");
      return;
    }
    setSaving(true);
    try {
      const draft = await generateAiDraft({
        kind,
        vacancyId,
        candidateId: needsCandidate ? candidateId : undefined,
      });
      await onCreated(draft);
    } catch (error) {
      toast.error(
        "Unable to create draft",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="New draft"
      subtitle="Generate job text, an interview kit, or a screening note from a live vacancy."
      onClose={onClose}
    >
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Kind
          <select
            className="mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            value={kind}
            onChange={(event) => setKind(event.target.value as ApiAiDraftKind)}
          >
            {draftKindOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Vacancy
          <select
            className="mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            value={vacancyId}
            onChange={(event) => {
              setVacancyId(event.target.value);
              setCandidateId("");
            }}
          >
            {vacancies.length === 0 ? (
              <option value="">No open vacancies</option>
            ) : (
              vacancies.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.title}
                </option>
              ))
            )}
          </select>
        </label>
        {needsCandidate ? (
          <label className="block text-sm font-medium text-navy">
            Candidate
            <select
              className="mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              value={candidateId}
              onChange={(event) => setCandidateId(event.target.value)}
            >
              <option value="">Select candidate</option>
              {candidates.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.candidateName}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button
          type="button"
          disabled={saving || !vacancyId}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Generating…" : "Generate draft"}
        </button>
      </div>
    </ModalShell>
  );
}
