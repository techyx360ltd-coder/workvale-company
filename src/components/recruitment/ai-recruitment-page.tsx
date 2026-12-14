"use client";

import Link from "next/link";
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
  aiRecruitmentTabs,
  assistantPrompts,
  assistantReply,
  demoAiDrafts,
  demoAiMatches,
  draftKindOptions,
  matchFitOptions,
  openingAssistantMessage,
  type AiDraft,
  type AiDraftKind,
  type AiDraftStatus,
  type AiMatch,
  type AiRecruitmentTab,
  type AssistantMessage,
  type MatchFit,
} from "@/lib/demo-ai-recruitment";
import { toast } from "@/lib/toast";

function FitPill({ fit }: { fit: MatchFit }) {
  const styles: Record<MatchFit, string> = {
    Strong: "bg-primary-soft text-primary",
    Review: "bg-[#fff4e5] text-warning",
    Low: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[fit]}`}
    >
      {fit}
    </span>
  );
}

function DraftStatusPill({ status }: { status: AiDraftStatus }) {
  const styles: Record<AiDraftStatus, string> = {
    Ready: "bg-primary-soft text-primary",
    "Needs review": "bg-[#fff4e5] text-warning",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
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
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<AiRecruitmentTab>("shortlist");
  const [search, setSearch] = useState("");
  const [vacancyFocus, setVacancyFocus] = useState("all");
  const [fitFilter, setFitFilter] = useState<MatchFit | "all">("all");
  const [kindFilter, setKindFilter] = useState<AiDraftKind | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [matches] = useState(demoAiMatches);
  const [drafts, setDrafts] = useState(demoAiDrafts);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    openingAssistantMessage,
  ]);
  const [prompt, setPrompt] = useState("");
  const [detail, setDetail] = useState<AiMatch | null>(null);
  const [preview, setPreview] = useState<AiDraft | null>(null);
  const [pinned, setPinned] = useState<string[]>([]);

  const vacancies = useMemo(() => {
    return Array.from(new Set(matches.map((row) => row.vacancyTitle))).sort();
  }, [matches]);

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matches.filter((row) => {
      if (vacancyFocus !== "all" && row.vacancyTitle !== vacancyFocus) return false;
      if (fitFilter !== "all" && row.fit !== fitFilter) return false;
      if (!q) return true;
      return (
        row.candidateName.toLowerCase().includes(q) ||
        row.vacancyTitle.toLowerCase().includes(q) ||
        row.reason.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [matches, search, vacancyFocus, fitFilter]);

  const filteredDrafts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drafts.filter((row) => {
      if (kindFilter !== "all" && row.kind !== kindFilter) return false;
      if (vacancyFocus !== "all" && row.vacancyTitle !== vacancyFocus) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.kind.toLowerCase().includes(q) ||
        row.vacancyTitle.toLowerCase().includes(q)
      );
    });
  }, [drafts, search, kindFilter, vacancyFocus]);

  const list = tab === "drafts" ? filteredDrafts : filteredMatches;
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return list.slice(start, start + pageSize);
  }, [list, page, pageSize]);

  const stats = useMemo(() => {
    const roles = new Set(matches.map((row) => row.vacancyTitle)).size;
    const strong = matches.filter(
      (row) => row.fit === "Strong" && row.stage !== "Hired",
    ).length;
    const review = matches.filter((row) => row.fit === "Review").length;
    const ready = drafts.filter((row) => row.status === "Ready").length;
    return { roles, strong, review, ready };
  }, [matches, drafts]);

  useEffect(() => {
    setPage(1);
  }, [tab, search, vacancyFocus, fitFilter, kindFilter, pageSize]);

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
        row.stage,
        row.fit,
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

  function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const result = assistantReply(trimmed, vacancyFocus);
    const stamp = Date.now();
    setMessages((current) => [
      ...current,
      { id: `u-${stamp}`, role: "user", text: trimmed },
      { id: `a-${stamp}`, role: "assistant", text: result.text },
    ]);
    if (result.draft) {
      const draft: AiDraft = { id: `d-${stamp}`, ...result.draft };
      setDrafts((current) => [draft, ...current]);
      toast.success("Draft saved", "Open the Drafts tab to review it.");
    }
    setPrompt("");
    setTab("assistant");
  }

  function pin(row: AiMatch) {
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

  function markDraft(row: AiDraft) {
    setDrafts((current) =>
      current.map((item) =>
        item.id === row.id ? { ...item, status: "Ready" } : item,
      ),
    );
    setPreview((current) =>
      current?.id === row.id ? { ...current, status: "Ready" } : current,
    );
    toast.success("Draft marked ready", row.title);
  }

  async function copyDraft(row: AiDraft) {
    try {
      await navigator.clipboard.writeText(row.body);
      toast.success("Copied", row.title);
    } catch {
      toast.info("Copy unavailable", "Select the draft text from the preview.");
    }
  }

  function matchActions(row: AiMatch): RowActionItem[] {
    return [
      { label: "View reasoning", onClick: () => setDetail(row) },
      {
        label: pinned.includes(row.id) ? "Remove from shortlist" : "Add to shortlist",
        onClick: () => pin(row),
      },
      {
        label: "Interview questions",
        separatorBefore: true,
        onClick: () =>
          ask(`Write five interview questions for ${row.candidateName}`),
      },
    ];
  }

  function draftActions(row: AiDraft): RowActionItem[] {
    const items: RowActionItem[] = [
      { label: "Preview", onClick: () => setPreview(row) },
      { label: "Copy", onClick: () => void copyDraft(row) },
    ];
    if (row.status !== "Ready") {
      items.push({
        label: "Mark ready",
        separatorBefore: true,
        onClick: () => markDraft(row),
      });
    }
    return items;
  }

  const focusLabel =
    vacancyFocus === "all" ? "All open roles" : vacancyFocus;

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
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            <Link
              href="/job-vacancies"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Vacancies
            </Link>
            <Link
              href="/candidates"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Candidates
            </Link>
            <button
              type="button"
              onClick={() =>
                toast.info(
                  "Scoring queued",
                  "Live pipeline scoring will run once the assistant is connected.",
                )
              }
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Run scoring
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
            label="Roles scored"
            value={String(stats.roles)}
            hint="Vacancies in this preview"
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
              onVacancyChange={setVacancyFocus}
              onPromptChange={setPrompt}
              onAsk={ask}
            />
          ) : (
            <>
              <div className="space-y-3 border-b border-border px-4 py-4 sm:px-5">
                <label className="relative block">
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
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <CustomSelect
                    label="Vacancy"
                    value={vacancyFocus}
                    onChange={setVacancyFocus}
                    options={[
                      { value: "all", label: "All vacancies" },
                      ...vacancies.map((name) => ({ value: name, label: name })),
                    ]}
                  />
                  {tab === "drafts" ? (
                    <CustomSelect
                      label="Kind"
                      value={kindFilter}
                      onChange={(value) =>
                        setKindFilter(value as AiDraftKind | "all")
                      }
                      options={[
                        { value: "all", label: "All kinds" },
                        ...draftKindOptions.map((option) => ({
                          value: option,
                          label: option,
                        })),
                      ]}
                    />
                  ) : (
                    <CustomSelect
                      label="Fit"
                      value={fitFilter}
                      onChange={(value) =>
                        setFitFilter(value as MatchFit | "all")
                      }
                      options={[
                        { value: "all", label: "All fits" },
                        ...matchFitOptions.map((option) => ({
                          value: option,
                          label: option,
                        })),
                      ]}
                    />
                  )}
                </div>
              </div>

              {list.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-muted">
                    Nothing matches your filters.
                  </p>
                </div>
              ) : tab === "drafts" ? (
                <DraftTable
                  rows={paged as AiDraft[]}
                  actions={draftActions}
                  onOpen={setPreview}
                />
              ) : (
                <MatchTable
                  rows={paged as AiMatch[]}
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
            ask(`Write five interview questions for ${detail.candidateName}`)
          }
        />
      ) : null}
      {preview ? (
        <DraftPreviewModal
          record={preview}
          onClose={() => setPreview(null)}
          onCopy={() => void copyDraft(preview)}
          onReady={() => markDraft(preview)}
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
  rows: AiMatch[];
  pinned: string[];
  actions: (row: AiMatch) => RowActionItem[];
  onOpen: (row: AiMatch) => void;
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
                    <p className="text-xs text-muted">{row.stage}</p>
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
  rows: AiDraft[];
  actions: (row: AiDraft) => RowActionItem[];
  onOpen: (row: AiDraft) => void;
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
              <td className="px-5 py-3.5 text-muted">{row.kind}</td>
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
  onVacancyChange,
  onPromptChange,
  onAsk,
}: {
  messages: AssistantMessage[];
  prompt: string;
  focusLabel: string;
  vacancyFocus: string;
  vacancies: string[];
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
        </div>
        <div className="border-t border-border px-4 py-4 sm:px-5">
          <div className="mb-3 flex flex-wrap gap-2">
            {assistantPrompts.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onAsk(item)}
                className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface"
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
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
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
            ...vacancies.map((name) => ({ value: name, label: name })),
          ]}
        />
        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Using
          </p>
          <p className="mt-2 text-sm font-semibold text-navy">{focusLabel}</p>
          <p className="mt-2 text-sm text-muted">
            Replies use the sample shortlist on this page. Run scoring will
            read live candidates once the assistant is connected.
          </p>
        </div>
      </aside>
    </div>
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
  record: AiMatch;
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
            Score {record.score} · {record.stage}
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
}: {
  record: AiDraft;
  onClose: () => void;
  onCopy: () => void;
  onReady: () => void;
}) {
  return (
    <ModalShell
      title={record.title}
      subtitle={`${record.kind} · ${record.vacancyTitle}`}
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
        {record.status !== "Ready" ? (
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
