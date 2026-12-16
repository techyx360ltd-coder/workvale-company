"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import {
  getEmployeeRequestSummary,
  listEmployeeRequests,
  listOrgUsers,
  postEmployeeRequestDecision,
} from "@/lib/api";
import {
  employeeRequestPriorityOptions,
  employeeRequestStatusOptions,
  employeeRequestTypeOptions,
  mapApiEmployeeRequest,
  toApiEmployeeRequestPriority,
  toApiEmployeeRequestStatus,
  type EmployeeRequestPriority,
  type EmployeeRequestRecord,
  type EmployeeRequestStatus,
  type EmployeeRequestStep,
  type EmployeeRequestType,
} from "@/lib/demo-employee-requests";
import {
  resolveOrgUserForEmployeeName,
  sendDirectCompanyMessage,
} from "@/lib/leave-information";
import { toast } from "@/lib/toast";

function StatusPill({ status }: { status: EmployeeRequestStatus }) {
  const styles: Record<EmployeeRequestStatus, string> = {
    Pending: "bg-[#fff4e5] text-warning",
    "In progress": "bg-[#eef2ff] text-[#2857FF]",
    Completed: "bg-primary-soft text-primary",
    Rejected: "bg-[#fdecee] text-danger",
    Cancelled: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function PriorityPill({ priority }: { priority: EmployeeRequestPriority }) {
  const styles: Record<EmployeeRequestPriority, string> = {
    Low: "bg-surface text-muted",
    Normal: "bg-[#e8eef8] text-navy",
    High: "bg-[#fff4e5] text-warning",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[priority]}`}
    >
      {priority}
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

export function EmployeeRequestsPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [rows, setRows] = useState<EmployeeRequestRecord[]>([]);
  const [summary, setSummary] = useState({
    pending: 0,
    inProgress: 0,
    completedMonth: 0,
    high: 0,
    open: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    EmployeeRequestStatus | "all"
  >("all");
  const [typeFilter, setTypeFilter] = useState<EmployeeRequestType | "all">(
    "all",
  );
  const [priorityFilter, setPriorityFilter] = useState<
    EmployeeRequestPriority | "all"
  >("all");
  const [detailId, setDetailId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, listRes] = await Promise.all([
        getEmployeeRequestSummary(),
        listEmployeeRequests({
          status:
            statusFilter !== "all"
              ? (toApiEmployeeRequestStatus(statusFilter) as
                  | "pending"
                  | "in_progress"
                  | "completed"
                  | "rejected"
                  | "cancelled")
              : undefined,
          type: typeFilter !== "all" ? typeFilter : undefined,
          priority:
            priorityFilter !== "all"
              ? (toApiEmployeeRequestPriority(priorityFilter) as
                  | "low"
                  | "normal"
                  | "high")
              : undefined,
          search: search.trim() || undefined,
        }),
      ]);
      setSummary(summaryRes);
      setRows(listRes.items.map(mapApiEmployeeRequest));
    } catch (error) {
      toast.error(
        "Unable to load employee requests",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [priorityFilter, search, statusFilter, typeFilter]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const stats = summary;
  const filtered = rows;

  const detail = rows.find((row) => row.id === detailId) ?? null;

  function exportRequestsCsv() {
    const header = [
      "Reference",
      "Employee",
      "Number",
      "Type",
      "Subject",
      "Status",
      "Priority",
      "Submitted",
      "Needed by",
      "Client",
      "Department",
    ];
    const lines = filtered.map((row) =>
      [
        row.reference,
        row.employeeName,
        row.employeeNumber,
        row.type,
        row.subject,
        row.status,
        row.priority,
        row.submittedLabel,
        row.neededByLabel ?? "",
        row.clientCompany ?? "Internal",
        row.department,
      ]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `employee-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export downloaded", `${filtered.length} request(s).`);
  }

  async function messageEmployee(row: EmployeeRequestRecord) {
    try {
      let userId = row.employeeUserId;
      if (!userId) {
        const users = await listOrgUsers();
        userId =
          resolveOrgUserForEmployeeName(row.employeeName, users)?.id ?? null;
      }
      if (!userId) {
        toast.error(
          "No portal user",
          "This employee has no WorkVale login linked yet.",
        );
        return;
      }
      const firstName = row.employeeName.trim().split(/\s+/)[0] ?? "there";
      const conversationId = await sendDirectCompanyMessage(
        userId,
        `Hi ${firstName},\n\nRegarding your request ${row.reference} (${row.type}):\n\n`,
      );
      toast.success("Message started", "Opening Messages…");
      router.push(`/messages?conversation=${encodeURIComponent(conversationId)}`);
    } catch (error) {
      toast.error(
        "Unable to message employee",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function canActOn(row: EmployeeRequestRecord) {
    return (row.approvalSteps ?? []).some((step) => step.status === "current");
  }

  async function applyDecision(id: string, decision: "approve" | "reject") {
    try {
      const updated = await postEmployeeRequestDecision(id, { decision });
      const mapped = mapApiEmployeeRequest(updated);
      setRows((prev) => prev.map((row) => (row.id === mapped.id ? mapped : row)));
      toast.success(
        decision === "approve" ? "Step approved" : "Request rejected",
        decision === "approve"
          ? "The approval chain will move to the next stage, or complete."
          : "The request has been rejected.",
      );
      void loadRequests();
    } catch (error) {
      toast.error(
        "Unable to update request",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function rowActions(row: EmployeeRequestRecord): RowActionItem[] {
    const items: RowActionItem[] = [
      {
        label: "View details",
        onClick: () => setDetailId(row.id),
      },
      {
        label: "View employee",
        onClick: () =>
          router.push(
            `/employees?employee=${encodeURIComponent(row.employeeNumber)}`,
          ),
      },
    ];

    if (canActOn(row)) {
      items.push({
        label: "Approve current step",
        onClick: () => void applyDecision(row.id, "approve"),
      });
      items.push({
        label: "Reject",
        tone: "danger",
        separatorBefore: true,
        onClick: () => void applyDecision(row.id, "reject"),
      });
    }

    items.push({
      label: "Message employee",
      separatorBefore: true,
      onClick: () => void messageEmployee(row),
    });

    return items;
  }

  return (
    <>
      <Topbar
        breadcrumb="Workforce Operations / Employee Requests"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Employee Requests
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Letters, profile updates, shift swaps, and other HR requests that
              sit outside leave.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            <Link
              href="/approval-workflow"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Approval workflows
            </Link>
            <button
              type="button"
              onClick={() => exportRequestsCsv()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Export
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Pending"
            value={String(stats.pending)}
            hint={`${stats.high} high priority`}
            tone="warning"
          />
          <StatCard
            label="In progress"
            value={String(stats.inProgress)}
            hint="With HR or ops"
            tone="muted"
          />
          <StatCard
            label="Completed (Dec)"
            value={String(stats.completedMonth)}
            hint="This month"
            tone="success"
          />
          <StatCard
            label="Open total"
            value={String(stats.open)}
            hint="Awaiting close"
            tone="muted"
          />
        </div>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="space-y-3 border-b border-border px-4 py-4 sm:px-5">
            <label className="relative block">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search employee, reference, or subject"
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <CustomSelect
                label="Status"
                value={statusFilter}
                onChange={(value) =>
                  setStatusFilter(value as EmployeeRequestStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  ...employeeRequestStatusOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Type"
                value={typeFilter}
                onChange={(value) =>
                  setTypeFilter(value as EmployeeRequestType | "all")
                }
                options={[
                  { value: "all", label: "All types" },
                  ...employeeRequestTypeOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Priority"
                value={priorityFilter}
                onChange={(value) =>
                  setPriorityFilter(value as EmployeeRequestPriority | "all")
                }
                options={[
                  { value: "all", label: "All priorities" },
                  ...employeeRequestPriorityOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-muted">Loading employee requests…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-muted">
                No employee requests match your filters.
              </p>
            </div>
          ) : (
            <div className="max-h-[34rem] min-w-0 overflow-auto">
              <table className="w-full min-w-[920px] text-left text-sm whitespace-nowrap">
                <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Employee</th>
                    <th className="px-5 py-3 font-medium">Reference</th>
                    <th className="px-5 py-3 font-medium">Type</th>
                    <th className="px-5 py-3 font-medium">Subject</th>
                    <th className="px-5 py-3 font-medium">Submitted</th>
                    <th className="px-5 py-3 font-medium">Priority</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setDetailId(row.id)}
                      className="cursor-pointer border-t border-border transition hover:bg-surface"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar initials={row.initials} accent={row.accent} />
                          <div className="min-w-0">
                            <p className="font-semibold text-navy">
                              {row.employeeName}
                            </p>
                            <p className="text-xs text-muted">
                              {row.employeeNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-navy">
                        {row.reference}
                      </td>
                      <td className="px-5 py-3.5 text-navy">{row.type}</td>
                      <td className="max-w-[240px] truncate px-5 py-3.5 text-muted">
                        {row.subject}
                      </td>
                      <td className="px-5 py-3.5 text-muted">
                        {row.submittedLabel}
                      </td>
                      <td className="px-5 py-3.5">
                        <PriorityPill priority={row.priority} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusPill status={row.status} />
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <RowActionsMenu
                          aria-label={`Actions for ${row.reference}`}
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
        </section>
      </div>

      {detail ? (
        <RequestDetailModal
          record={detail}
          onClose={() => setDetailId(null)}
          onApprove={() => void applyDecision(detail.id, "approve")}
          onReject={() => void applyDecision(detail.id, "reject")}
          onMessage={() => void messageEmployee(detail)}
        />
      ) : null}
    </>
  );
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

function RequestDetailModal({
  record,
  onClose,
  onApprove,
  onReject,
  onMessage,
}: {
  record: EmployeeRequestRecord;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  onMessage: () => void;
}) {
  const steps = record.approvalSteps ?? [];
  const canAct = steps.some((step) => step.status === "current");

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
            <h3 className="text-lg font-semibold text-navy">{record.reference}</h3>
            <p className="mt-1 text-sm text-muted">
              {record.employeeName} · {record.type}
            </p>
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

        <div className="overflow-y-auto p-6">
          <div className="flex items-center gap-3">
            <Avatar initials={record.initials} accent={record.accent} />
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <p className="font-semibold text-navy">{record.employeeName}</p>
                <Link
                  href={`/employees?employee=${encodeURIComponent(record.employeeNumber)}`}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  View employee details
                </Link>
              </div>
              <p className="text-xs text-muted">
                {record.jobTitle} · {record.employeeNumber}
              </p>
              <p className="text-xs text-muted">
                {record.clientCompany ?? "Internal"} · {record.workLocation}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <StatusPill status={record.status} />
            <PriorityPill priority={record.priority} />
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <DetailTile label="Subject" value={record.subject} />
            <DetailTile label="Submitted" value={record.submittedLabel} />
            <DetailTile label="Needed by" value={record.neededByLabel ?? "—"} />
            <DetailTile label="Assigned to" value={record.assignedTo ?? "Unassigned"} />
            <DetailTile label="Details" value={record.details} multiline />
            {record.notes ? (
              <DetailTile label="Internal note" value={record.notes} multiline />
            ) : null}
            <DetailTile
              label="Workflow"
              value={record.workflowName ?? "Default employee request chain"}
            />
          </dl>

          {steps.length > 0 ? (
            <div className="mt-6 rounded-xl border border-border bg-surface/50 px-4 py-4">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Approval chain
              </p>
              <ol className="mt-3 space-y-3">
                {steps.map((step) => (
                  <ApprovalStepItem key={step.id} step={step} />
                ))}
              </ol>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-2">
            {canAct ? (
              <>
                <button
                  type="button"
                  onClick={onApprove}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Approve current step
                </button>
                <button
                  type="button"
                  onClick={onReject}
                  className="rounded-xl border border-danger/30 px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee]"
                >
                  Reject
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={onMessage}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Message employee
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ApprovalStepItem({ step }: { step: EmployeeRequestStep }) {
  const dotClass =
    step.status === "completed"
      ? "bg-primary"
      : step.status === "current"
        ? "bg-warning ring-4 ring-[#fff4e5]"
        : step.status === "rejected"
          ? "bg-danger"
          : "bg-border";
  const statusLabel =
    step.status === "completed"
      ? "Done"
      : step.status === "current"
        ? "Waiting"
        : step.status === "rejected"
          ? "Rejected"
          : step.status === "skipped"
            ? "Skipped"
            : "Upcoming";
  return (
    <li className="flex gap-3">
      <span
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-navy">{step.role}</p>
        <p className="text-xs text-muted">
          {statusLabel}
          {step.actor ? ` · ${step.actor}` : ""}
          {step.actedAt ? ` · ${step.actedAt}` : ""}
        </p>
        {step.note ? <p className="mt-1 text-xs text-navy">{step.note}</p> : null}
      </div>
    </li>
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