"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { FieldInput, FieldSelect, FieldTextarea } from "@/components/clients/form-fields";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  addCompanySupportTicketNote,
  createCompanySupportTicket,
  downloadCompanySupportAttachment,
  getCompanySupportTicket,
  listCompanySupportTickets,
  type ApiCompanySupportTicketStats,
} from "@/lib/api";
import {
  demoSupportArticles,
  mapApiSupportTicket,
  supportCategoryOptions,
  supportChannels,
  ticketCategoryOptions,
  ticketPriorityOptions,
  toApiTicketCategory,
  toApiTicketPriority,
  type SupportCategory,
  type SupportTicket,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/demo-help-support";
import { toast } from "@/lib/toast";

const openStatuses = new Set<TicketStatus>([
  "Open",
  "In progress",
  "Waiting on company",
]);

function TicketStatusPill({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, string> = {
    Open: "bg-[#fff4e5] text-warning",
    "In progress": "bg-[#eef2ff] text-[#2857FF]",
    "Waiting on company": "bg-[#e8f4ff] text-[#1769ad]",
    Resolved: "bg-primary-soft text-primary",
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

export function HelpSupportPage() {
  const { openSidebar } = useDashboardShell();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState<ApiCompanySupportTicketStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<SupportCategory | "all">("all");
  const [openArticleId, setOpenArticleId] = useState<string | null>(
    demoSupportArticles[0]?.id ?? null,
  );
  const [helpCentreExpanded, setHelpCentreExpanded] = useState(true);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [detailTicket, setDetailTicket] = useState<SupportTicket | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [replyAttachment, setReplyAttachment] = useState<File | null>(null);
  const [replySaving, setReplySaving] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [ticketForm, setTicketForm] = useState({
    subject: "",
    category: "Other" as TicketCategory,
    priority: "Medium" as TicketPriority,
    description: "",
  });

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listCompanySupportTickets();
      setTickets(response.items.map(mapApiSupportTicket));
      setStats(response.stats);
    } catch (error) {
      toast.error(
        "Could not load support requests",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const articles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demoSupportArticles.filter((article) => {
      if (category !== "all" && article.category !== category) return false;
      if (!q) return true;
      return (
        article.question.toLowerCase().includes(q) ||
        article.answer.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const openCount =
    stats?.open ??
    tickets.filter((ticket) => openStatuses.has(ticket.status)).length;

  const totalPages = Math.max(1, Math.ceil(tickets.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedTickets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return tickets.slice(start, start + pageSize);
  }, [tickets, currentPage, pageSize]);

  async function openTicketDetail(ticketId: string) {
    const cached = tickets.find((ticket) => ticket.id === ticketId) ?? null;
    if (cached) setDetailTicket(cached);
    setReplyDraft("");
    setReplyAttachment(null);
    setDetailLoading(true);
    try {
      const response = await getCompanySupportTicket(ticketId);
      const mapped = mapApiSupportTicket(response);
      setDetailTicket(mapped);
      setTickets((prev) =>
        prev.map((ticket) => (ticket.id === mapped.id ? mapped : ticket)),
      );
    } catch (error) {
      toast.error(
        "Could not open request",
        error instanceof Error ? error.message : "Please try again.",
      );
      if (!cached) setDetailTicket(null);
    } finally {
      setDetailLoading(false);
    }
  }

  async function submitReply(event: FormEvent) {
    event.preventDefault();
    if (!detailTicket) return;
    if (detailTicket.status === "Closed") {
      toast.error("Ticket closed", "Closed requests cannot receive replies.");
      return;
    }
    if (!replyDraft.trim() && !replyAttachment) {
      toast.error(
        "Missing reply",
        "Enter a message or attach a file for Workvale support.",
      );
      return;
    }

    setReplySaving(true);
    try {
      const updated = await addCompanySupportTicketNote(detailTicket.id, {
        body: replyDraft.trim(),
        attachment: replyAttachment,
      });
      const mapped = mapApiSupportTicket(updated);
      setDetailTicket(mapped);
      setTickets((prev) =>
        prev.map((ticket) => (ticket.id === mapped.id ? mapped : ticket)),
      );
      setReplyDraft("");
      setReplyAttachment(null);
      toast.success("Reply sent", `${mapped.reference} was updated.`);
      await loadTickets();
    } catch (error) {
      toast.error(
        "Reply failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setReplySaving(false);
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function submitTicket(event: FormEvent) {
    event.preventDefault();
    if (ticketForm.subject.trim().length < 4) {
      toast.error("Missing subject", "Enter a short subject for your request.");
      return;
    }
    if (ticketForm.description.trim().length < 10) {
      toast.error(
        "Missing details",
        "Describe the issue so support can help.",
      );
      return;
    }

    setSaving(true);
    try {
      const created = await createCompanySupportTicket({
        subject: ticketForm.subject.trim(),
        description: ticketForm.description.trim(),
        category: toApiTicketCategory(ticketForm.category),
        priority: toApiTicketPriority(ticketForm.priority),
      });
      toast.success(
        "Request submitted",
        `${created.reference} was added to your support queue.`,
      );
      setTicketForm({
        subject: "",
        category: "Other",
        priority: "Medium",
        description: "",
      });
      setTicketOpen(false);
      setPage(1);
      await loadTickets();
    } catch (error) {
      toast.error(
        "Submit failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Topbar breadcrumb="Help & Support" onOpenSidebar={openSidebar} />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Help & Support
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Find answers for your company workspace, or contact Workvale
              support when you need a hand.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTicketOpen(true)}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Contact support
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <p className="text-sm text-muted">Open requests</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
              {openCount}
            </p>
            <p className="mt-2 text-xs font-medium text-warning">
              Waiting on Workvale support
            </p>
          </article>
          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <p className="text-sm text-muted">Help articles</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
              {demoSupportArticles.length}
            </p>
            <p className="mt-2 text-xs font-medium text-muted">
              Guides for company modules
            </p>
          </article>
          <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <p className="text-sm text-muted">Typical response</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
              1 day
            </p>
            <p className="mt-2 text-xs font-medium text-primary">
              Business hours, Africa/Lagos
            </p>
          </article>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {supportChannels.map((channel) => (
            <article
              key={channel.title}
              className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
            >
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                {channel.title}
              </p>
              <p className="mt-2 text-base font-semibold text-navy">
                {channel.detail}
              </p>
              <p className="mt-1.5 text-sm text-muted">{channel.hint}</p>
            </article>
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div
            className={`flex items-start justify-between gap-4 px-5 py-4 ${
              helpCentreExpanded ? "border-b border-border" : ""
            }`}
          >
            <div>
              <h2 className="text-base font-semibold text-navy">Help centre</h2>
              <p className="mt-1 text-sm text-muted">
                Search common questions about employees, clients, payroll, and
                access.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHelpCentreExpanded((prev) => !prev)}
              aria-expanded={helpCentreExpanded}
              aria-controls="help-centre-content"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-surface"
            >
              {helpCentreExpanded ? "Collapse" : "Expand"}
              <svg
                viewBox="0 0 16 16"
                className={`h-3.5 w-3.5 text-muted transition ${
                  helpCentreExpanded ? "" : "rotate-180"
                }`}
                fill="none"
                aria-hidden
              >
                <path
                  d="M4 10l4-4 4 4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          {helpCentreExpanded ? (
            <div id="help-centre-content">
              <div className="space-y-4 border-b border-border px-5 py-4">
                <label className="relative block">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search help articles"
                    className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory("all")}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold ${
                      category === "all"
                        ? "bg-navy text-white"
                        : "bg-surface text-muted hover:text-navy"
                    }`}
                  >
                    All topics
                  </button>
                  {supportCategoryOptions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className={`rounded-full px-3.5 py-2 text-sm font-semibold ${
                        category === item
                          ? "bg-navy text-white"
                          : "bg-surface text-muted hover:text-navy"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {articles.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <h3 className="text-lg font-semibold text-navy">
                    No articles match your search.
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                    Try another keyword or contact support with the details.
                  </p>
                </div>
              ) : (
                <ul>
                  {articles.map((article) => {
                    const open = openArticleId === article.id;
                    return (
                      <li key={article.id} className="border-t border-border">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenArticleId(open ? null : article.id)
                          }
                          className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
                        >
                          <span>
                            <span className="block text-xs font-semibold tracking-wide text-primary uppercase">
                              {article.category}
                            </span>
                            <span className="mt-1 block font-semibold text-navy">
                              {article.question}
                            </span>
                          </span>
                          <span className="mt-1 text-sm font-semibold text-muted">
                            {open ? "−" : "+"}
                          </span>
                        </button>
                        {open ? (
                          <p className="px-5 pb-4 text-sm text-muted">
                            {article.answer}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}
        </section>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-navy">
              Your support requests
            </h2>
            <p className="mt-1 text-sm text-muted">
              Requests raised from this company workspace.
            </p>
          </div>
          {loading ? (
            <div className="px-6 py-14 text-center text-sm text-muted">
              Loading support requests…
            </div>
          ) : tickets.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <h3 className="text-lg font-semibold text-navy">
                No support requests yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Contact Workvale support when you need help with billing,
                access, or workspace issues.
              </p>
              <button
                type="button"
                onClick={() => setTicketOpen(true)}
                className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Contact support
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[920px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Reference</th>
                      <th className="px-5 py-3 font-medium">Subject</th>
                      <th className="px-5 py-3 font-medium">Category</th>
                      <th className="px-5 py-3 font-medium">Priority</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Updated</th>
                      <th className="px-5 py-3 font-medium">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedTickets.map((ticket) => (
                      <tr key={ticket.id} className="border-t border-border">
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => void openTicketDetail(ticket.id)}
                            className="font-semibold text-primary hover:text-primary-hover hover:underline"
                          >
                            {ticket.reference}
                          </button>
                        </td>
                        <td className="px-5 py-4 text-navy">{ticket.subject}</td>
                        <td className="px-5 py-4 text-muted">
                          {ticket.category}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {ticket.priority}
                        </td>
                        <td className="px-5 py-4">
                          <TicketStatusPill status={ticket.status} />
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {ticket.updatedAt}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <RowActionsMenu
                            aria-label={`Actions for ${ticket.reference}`}
                            items={[
                              {
                                label: "View details",
                                onClick: () => {
                                  void openTicketDetail(ticket.id);
                                },
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={tickets.length}
                itemLabel="requests"
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </>
          )}
        </section>
      </div>

      {detailTicket ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-navy/40 animate-fade-in"
            aria-label="Close support request"
            onClick={() => setDetailTicket(null)}
          />
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
            <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
              <div>
                <p className="text-xs font-semibold tracking-wide text-primary uppercase">
                  {detailTicket.reference}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-navy">
                  {detailTicket.subject}
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <TicketStatusPill status={detailTicket.status} />
                  <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
                    {detailTicket.priority}
                  </span>
                  <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
                    {detailTicket.category}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailTicket(null)}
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

            <div className="space-y-5 overflow-y-auto px-6 py-5">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Requester
                  </dt>
                  <dd className="mt-1 text-navy">
                    {detailTicket.requesterName}
                    <span className="mt-0.5 block text-muted">
                      {detailTicket.requesterEmail}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Assignee
                  </dt>
                  <dd className="mt-1 text-navy">
                    {detailTicket.assigneeName ?? "Unassigned"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Created
                  </dt>
                  <dd className="mt-1 text-navy">{detailTicket.createdAt}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Updated
                  </dt>
                  <dd className="mt-1 text-navy">{detailTicket.updatedAt}</dd>
                </div>
              </dl>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold text-navy">Thread</h4>
                  {detailLoading ? (
                    <span className="text-xs text-muted">Refreshing…</span>
                  ) : null}
                </div>
                <ul className="mt-3 space-y-3">
                  <li className="rounded-xl border border-border bg-surface px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-navy">
                        {detailTicket.requesterName}
                        <span className="ml-2 text-xs font-semibold text-primary">
                          Original request
                        </span>
                      </p>
                      <span className="text-xs text-muted">
                        {detailTicket.createdAt}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-muted">
                      {detailTicket.description}
                    </p>
                  </li>
                  {detailTicket.notes.map((note) => (
                    <li
                      key={note.id}
                      className={`rounded-xl border border-border px-4 py-3 ${
                        note.fromCompany ? "bg-surface" : "bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-navy">
                          {note.authorName}
                          <span
                            className={`ml-2 text-xs font-semibold ${
                              note.fromCompany
                                ? "text-primary"
                                : "text-muted"
                            }`}
                          >
                            {note.fromCompany
                              ? "Company reply"
                              : "Workvale support"}
                          </span>
                        </p>
                        <span className="text-xs text-muted">
                          {note.createdAt}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-muted">
                        {note.body}
                      </p>
                      {note.attachment ? (
                        <button
                          type="button"
                          onClick={() => {
                            void downloadCompanySupportAttachment(
                              note.attachment!.downloadPath,
                              note.attachment!.fileName,
                            ).catch((error) =>
                              toast.error(
                                "Download failed",
                                error instanceof Error
                                  ? error.message
                                  : "Please try again.",
                              ),
                            );
                          }}
                          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                        >
                          {note.attachment.fileName}
                          {note.attachment.fileSize
                            ? ` · ${formatFileSize(note.attachment.fileSize)}`
                            : ""}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {detailTicket.notes.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">
                    No replies yet. Add an update below, or wait for Workvale
                    support.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-3 border-t border-border px-6 py-4">
              {detailTicket.status === "Closed" ? (
                <p className="text-sm text-muted">
                  This request is closed and cannot receive new replies.
                </p>
              ) : (
                <form onSubmit={submitReply} className="space-y-3">
                  <FieldTextarea
                    id="supportReply"
                    label="Your reply"
                    value={replyDraft}
                    onChange={setReplyDraft}
                    placeholder="Add more detail or answer Workvale support"
                  />
                  <div>
                    <label
                      htmlFor="supportReplyAttachment"
                      className="mb-1.5 block text-sm font-semibold text-navy"
                    >
                      Attachment
                    </label>
                    <input
                      id="supportReplyAttachment"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
                      onChange={(event) =>
                        setReplyAttachment(event.target.files?.[0] ?? null)
                      }
                      className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold file:text-navy hover:file:bg-border/40"
                    />
                    {replyAttachment ? (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm">
                        <span className="truncate text-navy">
                          {replyAttachment.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyAttachment(null)}
                          className="shrink-0 font-semibold text-muted hover:text-navy"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs text-muted">
                        Optional. PNG, JPEG, WebP, or GIF up to 5MB.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      disabled={replySaving}
                      onClick={() => {
                        setDetailTicket(null);
                        setReplyDraft("");
                        setReplyAttachment(null);
                      }}
                      className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={replySaving}
                      className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                    >
                      {replySaving ? "Sending…" : "Send reply"}
                    </button>
                  </div>
                </form>
              )}
              {detailTicket.status === "Closed" ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailTicket(null);
                      setReplyDraft("");
                      setReplyAttachment(null);
                    }}
                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                  >
                    Close
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {ticketOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-navy/40 animate-fade-in"
            aria-label="Close support form"
            onClick={() => {
              if (!saving) setTicketOpen(false);
            }}
          />
          <form
            onSubmit={submitTicket}
            className="relative w-full max-w-lg rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-navy">
                  Contact support
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Tell us what you need help with in your company workspace.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setTicketOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy disabled:opacity-60"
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

            <div className="mt-5 space-y-4">
              <FieldInput
                id="supportSubject"
                label="Subject"
                required
                value={ticketForm.subject}
                onChange={(value) =>
                  setTicketForm((prev) => ({ ...prev, subject: value }))
                }
                placeholder="Short summary of the issue"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldSelect
                  label="Category"
                  required
                  value={ticketForm.category}
                  onChange={(value) =>
                    setTicketForm((prev) => ({
                      ...prev,
                      category: value as TicketCategory,
                    }))
                  }
                  options={ticketCategoryOptions}
                />
                <FieldSelect
                  label="Priority"
                  required
                  value={ticketForm.priority}
                  onChange={(value) =>
                    setTicketForm((prev) => ({
                      ...prev,
                      priority: value as TicketPriority,
                    }))
                  }
                  options={ticketPriorityOptions}
                />
              </div>
              <FieldTextarea
                id="supportDescription"
                label="Description"
                required
                value={ticketForm.description}
                onChange={(value) =>
                  setTicketForm((prev) => ({ ...prev, description: value }))
                }
                placeholder="What happened, and what did you expect?"
              />
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => setTicketOpen(false)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {saving ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
