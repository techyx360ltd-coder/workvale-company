"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import {
  getLeaveSummary,
  listClients,
  listLeaveBalances,
  listLeaveRequests,
  listLeaveTypes,
  listLeaveUpcoming,
  patchLeaveBalance,
  postLeaveRequestDecision,
} from "@/lib/api";
import {
  leaveManagementTabs,
  leaveRequestStatusOptions,
  type LeaveApprovalStep,
  type LeaveBalanceSummary,
  type LeaveInformationRequest,
  type LeaveManagementTab,
  type LeaveRequest,
  type LeaveRequestStatus,
  type UpcomingLeave,
} from "@/lib/demo-leave";
import {
  mapApiLeaveBalance,
  mapApiLeaveRequest,
  mapApiLeaveSummary,
  mapApiUpcomingLeave,
  toApiLeaveStatus,
  type LeaveSummaryStats,
  type LeaveTypeOption,
} from "@/lib/leave-api";
import { RequestLeaveInformationModal } from "@/components/workforce/request-leave-information-modal";
import { toast } from "@/lib/toast";

function LeaveStatusPill({ status }: { status: LeaveRequestStatus }) {
  const styles: Record<LeaveRequestStatus, string> = {
    Pending: "bg-[#fff4e5] text-warning",
    Approved: "bg-primary-soft text-primary",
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

function Avatar({
  initials,
  accent,
  size = "md",
}: {
  initials: string;
  accent: string;
  size?: "md" | "sm";
}) {
  const dim = size === "sm" ? "h-9 w-9 text-[11px]" : "h-10 w-10 text-xs";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${dim}`}
      style={{ backgroundColor: accent }}
    >
      {initials}
    </span>
  );
}

export function LeaveManagementPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<LeaveManagementTab>("requests");
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [balances, setBalances] = useState<LeaveBalanceSummary[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingLeave[]>([]);
  const [summary, setSummary] = useState<LeaveSummaryStats | null>(null);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeOption[]>([]);
  const [clientOptions, setClientOptions] = useState<
    { id: string; name: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<LeaveRequestStatus | "all">(
    "all",
  );
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [detailRequestId, setDetailRequestId] = useState<string | null>(null);
  const [detailBalanceId, setDetailBalanceId] = useState<string | null>(null);
  const [detailUpcomingId, setDetailUpcomingId] = useState<string | null>(null);
  const [infoRequestLeave, setInfoRequestLeave] =
    useState<LeaveRequest | null>(null);
  const [adjustBalance, setAdjustBalance] =
    useState<LeaveBalanceSummary | null>(null);
  const [adjustValue, setAdjustValue] = useState("");
  const [adjustSaving, setAdjustSaving] = useState(false);

  const clientQuery =
    clientCompany === "all" ? undefined : clientCompany;

  const loadLeaveData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        summaryRes,
        requestsRes,
        balancesRes,
        upcomingRes,
        typesRes,
        clientsRes,
      ] = await Promise.all([
        getLeaveSummary(),
        listLeaveRequests({
          status:
            statusFilter !== "all"
              ? (toApiLeaveStatus(statusFilter) as
                  | "pending"
                  | "approved"
                  | "rejected"
                  | "cancelled")
              : undefined,
          leaveTypeId: leaveTypeFilter !== "all" ? leaveTypeFilter : undefined,
          clientId: clientQuery,
          search: search.trim() || undefined,
        }),
        listLeaveBalances({
          clientId: clientQuery,
          search: search.trim() || undefined,
        }),
        listLeaveUpcoming(),
        listLeaveTypes(),
        listClients(),
      ]);

      setSummary(mapApiLeaveSummary(summaryRes));
      setRequests(requestsRes.items.map(mapApiLeaveRequest));
      setBalances(balancesRes.items.map(mapApiLeaveBalance));
      setUpcoming(upcomingRes.items.map(mapApiUpcomingLeave));
      setLeaveTypes(typesRes.items.map((row) => ({ id: row.id, name: row.name })));
      setClientOptions(
        clientsRes.map((row) => ({ id: row.id, name: row.name })).sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );
    } catch (error) {
      toast.error(
        "Unable to load leave data",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [clientQuery, leaveTypeFilter, search, statusFilter]);

  useEffect(() => {
    void loadLeaveData();
  }, [loadLeaveData]);

  const stats = summary ?? {
    pending: 0,
    awaitingHr: 0,
    approvedMonth: 0,
    onLeaveNow: 0,
    upcoming: 0,
  };

  const filteredRequests = requests;
  const filteredBalances = balances;
  const filteredUpcoming = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q && clientCompany === "all") return upcoming;
    return upcoming.filter((row) => {
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        const client = clientOptions.find((item) => item.id === clientCompany);
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== client?.name
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.leaveType.toLowerCase().includes(q) ||
        row.workLocation.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [upcoming, search, clientCompany, clientOptions]);

  const detailRequest =
    requests.find((row) => row.id === detailRequestId) ?? null;
  const detailBalance =
    balances.find((row) => row.id === detailBalanceId) ?? null;
  const detailUpcoming =
    upcoming.find((row) => row.id === detailUpcomingId) ?? null;

  function exportLeaveCsv() {
    const header = [
      "Reference",
      "Employee",
      "Number",
      "Type",
      "Status",
      "Start",
      "End",
      "Days",
      "Client",
      "Department",
    ];
    const lines = filteredRequests.map((row) =>
      [
        row.reference,
        row.employeeName,
        row.employeeNumber,
        row.leaveType,
        row.status,
        row.startLabel,
        row.endLabel,
        row.businessDays,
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
    link.download = `leave-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export downloaded", `${filteredRequests.length} leave request(s).`);
  }

  function openAdjustBalance(row: LeaveBalanceSummary) {
    setAdjustBalance(row);
    setAdjustValue(String(row.annualEntitled));
  }

  async function saveAdjustBalance() {
    if (!adjustBalance) return;
    const entitled = Number(adjustValue);
    if (!Number.isFinite(entitled) || entitled < 0) {
      toast.error("Invalid entitlement", "Enter a non-negative number of days.");
      return;
    }
    setAdjustSaving(true);
    try {
      const updated = await patchLeaveBalance(adjustBalance.id, entitled);
      const mapped = mapApiLeaveBalance(updated);
      setBalances((prev) =>
        prev.map((row) => (row.id === mapped.id ? mapped : row)),
      );
      setDetailBalanceId(mapped.id);
      setAdjustBalance(null);
      toast.success(
        "Balance updated",
        `${mapped.employeeName} annual entitlement is now ${mapped.annualEntitled} days.`,
      );
    } catch (error) {
      toast.error(
        "Unable to adjust balance",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setAdjustSaving(false);
    }
  }

  function hrCanActOnRequest(request: LeaveRequest) {
    if (request.status !== "Pending") return false;
    return request.approvalSteps.some(
      (step) => step.role === "Company HR" && step.status === "current",
    );
  }

  function openLeaveRequest(requestId: string) {
    setTab("requests");
    setDetailUpcomingId(null);
    setDetailBalanceId(null);
    setDetailRequestId(requestId);
  }

  function openInfoRequest(request: LeaveRequest) {
    setInfoRequestLeave(request);
  }

  function recordInformationRequest(
    leaveId: string,
    entry: LeaveInformationRequest,
  ) {
    setRequests((prev) =>
      prev.map((row) =>
        row.id === leaveId
          ? {
              ...row,
              informationRequests: [...(row.informationRequests ?? []), entry],
            }
          : row,
      ),
    );
  }

  async function applyHrDecision(
    requestId: string,
    decision: "Approved" | "Rejected",
  ) {
    try {
      const updated = await postLeaveRequestDecision(requestId, {
        decision: decision === "Approved" ? "approve" : "reject",
      });
      const mapped = mapApiLeaveRequest(updated);
      setRequests((prev) =>
        prev.map((row) => (row.id === mapped.id ? mapped : row)),
      );
      toast.success(
        decision === "Approved" ? "Leave approved" : "Leave rejected",
        "Balances will refresh automatically.",
      );
      void loadLeaveData();
    } catch (error) {
      toast.error(
        decision === "Approved" ? "Approval failed" : "Rejection failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function requestRowActions(row: LeaveRequest): RowActionItem[] {
    const items: RowActionItem[] = [
      {
        label: "View details",
        onClick: () => setDetailRequestId(row.id),
      },
    ];
    if (hrCanActOnRequest(row)) {
      items.push(
        {
          label: "Approve as HR",
          onClick: () => applyHrDecision(row.id, "Approved"),
        },
        {
          label: "Reject",
          tone: "danger",
          separatorBefore: true,
          onClick: () => applyHrDecision(row.id, "Rejected"),
        },
      );
    }
    items.push({
      label: "Request information",
      separatorBefore: hrCanActOnRequest(row),
      onClick: () => openInfoRequest(row),
    });
    items.push({
      label: "View in attendance",
      separatorBefore: true,
      onClick: () =>
        router.push(
          `/attendance?employee=${encodeURIComponent(row.employeeNumber)}`,
        ),
    });
    return items;
  }

  function balanceRowActions(row: LeaveBalanceSummary): RowActionItem[] {
    return [
      {
        label: "View balances",
        onClick: () => setDetailBalanceId(row.id),
      },
      {
        label: "View leave requests",
        onClick: () => {
          setTab("requests");
          setSearch(row.employeeName);
        },
      },
      {
        label: "Adjust balance",
        onClick: () => openAdjustBalance(row),
      },
    ];
  }

  function upcomingRowActions(row: UpcomingLeave): RowActionItem[] {
    return [
      {
        label: "View details",
        onClick: () => setDetailUpcomingId(row.id),
      },
      {
        label: "Open leave request",
        onClick: () => openLeaveRequest(row.requestId),
      },
      {
        label: "View deployments",
        separatorBefore: true,
        onClick: () =>
          router.push(
            `/contracts-deployments?search=${encodeURIComponent(row.employeeName)}`,
          ),
      },
    ];
  }

  return (
    <>
      <Topbar
        breadcrumb="Workforce Operations / Leave Management"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Leave Management
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Review requests, track entitlements, and see who is away from
              internal teams and client sites.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            <Link
              href="/approval-workflow"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Approval workflows
            </Link>
            <Link
              href="/company-settings?section=leave-settings"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Leave settings
            </Link>
            <button
              type="button"
              onClick={() => exportLeaveCsv()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Export
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Pending requests"
            value={String(stats.pending)}
            hint={`${stats.awaitingHr} awaiting HR`}
            tone="warning"
          />
          <StatCard
            label="Approved (Dec)"
            value={String(stats.approvedMonth)}
            hint="This month"
            tone="success"
          />
          <StatCard
            label="On leave today"
            value={String(stats.onLeaveNow)}
            hint="Approved absences"
            tone="muted"
          />
          <StatCard
            label="Upcoming"
            value={String(stats.upcoming)}
            hint="Next two weeks"
            tone="muted"
          />
        </div>

        {loading ? (
          <p className="text-sm text-muted">Loading leave data…</p>
        ) : null}

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-5">
              {leaveManagementTabs.map((item) => (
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
                    tab === "balances"
                      ? "Search employee or department"
                      : tab === "upcoming"
                        ? "Search employee or location"
                        : "Search employee, reference, or client"
                  }
                  className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <div
                className={`grid gap-3 ${
                  tab === "requests"
                    ? "grid-cols-1 sm:grid-cols-3"
                    : "grid-cols-1 sm:max-w-md"
                }`}
              >
                {tab === "requests" ? (
                  <CustomSelect
                    label="Status"
                    value={statusFilter}
                    onChange={(value) =>
                      setStatusFilter(value as LeaveRequestStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      ...leaveRequestStatusOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                ) : null}
                {tab === "requests" ? (
                  <CustomSelect
                    label="Leave type"
                    value={leaveTypeFilter}
                    onChange={setLeaveTypeFilter}
                    options={[
                      { value: "all", label: "All types" },
                      ...leaveTypes.map((option) => ({
                        value: option.id,
                        label: option.name,
                      })),
                    ]}
                  />
                ) : null}
                <CustomSelect
                  label="Client / scope"
                  value={clientCompany}
                  onChange={setClientCompany}
                  options={[
                    { value: "all", label: "All scopes" },
                    { value: "internal", label: "Internal only" },
                    ...clientOptions.map((client) => ({
                      value: client.id,
                      label: client.name,
                    })),
                  ]}
                />
              </div>
            </div>

            {tab === "requests" ? (
              <RequestsTable rows={filteredRequests} getActions={requestRowActions} />
            ) : null}
            {tab === "balances" ? (
              <BalancesTable rows={filteredBalances} getActions={balanceRowActions} />
            ) : null}
            {tab === "upcoming" ? (
              <UpcomingTable rows={filteredUpcoming} getActions={upcomingRowActions} />
            ) : null}
        </section>
      </div>

      {detailRequest ? (
        <LeaveDetailModal
          onClose={() => setDetailRequestId(null)}
          title={detailRequest.reference}
        >
          <RequestDetail
            record={detailRequest}
            canHrAct={hrCanActOnRequest(detailRequest)}
            onApprove={() => applyHrDecision(detailRequest.id, "Approved")}
            onReject={() => applyHrDecision(detailRequest.id, "Rejected")}
            onRequestInfo={() => openInfoRequest(detailRequest)}
            onViewAttendance={() =>
              router.push(
                `/attendance?employee=${encodeURIComponent(detailRequest.employeeNumber)}`,
              )
            }
          />
        </LeaveDetailModal>
      ) : null}

      {detailBalance ? (
        <LeaveDetailModal
          onClose={() => setDetailBalanceId(null)}
          title={detailBalance.employeeName}
        >
          <BalanceDetail
            record={detailBalance}
            requests={requests}
            onAdjust={() => openAdjustBalance(detailBalance)}
            onOpenRequest={(requestId) => openLeaveRequest(requestId)}
          />
        </LeaveDetailModal>
      ) : null}

      {detailUpcoming ? (
        <LeaveDetailModal
          onClose={() => setDetailUpcomingId(null)}
          title={detailUpcoming.employeeName}
        >
          <UpcomingDetail
            record={detailUpcoming}
            request={
              requests.find((row) => row.id === detailUpcoming.requestId) ?? null
            }
            onOpenRequest={() => openLeaveRequest(detailUpcoming.requestId)}
            onViewCoverage={() =>
              router.push(
                `/contracts-deployments?search=${encodeURIComponent(detailUpcoming.employeeName)}`,
              )
            }
          />
        </LeaveDetailModal>
      ) : null}

      {adjustBalance ? (
        <LeaveDetailModal
          onClose={() => setAdjustBalance(null)}
          title="Adjust annual entitlement"
        >
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Update the annual leave entitlement for{" "}
              <span className="font-semibold text-navy">
                {adjustBalance.employeeName}
              </span>{" "}
              ({adjustBalance.year}).
            </p>
            <label className="block text-sm font-medium text-navy">
              Entitled days
              <input
                type="number"
                min={0}
                step={1}
                value={adjustValue}
                onChange={(event) => setAdjustValue(event.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <p className="text-xs text-muted">
              Used {adjustBalance.annualUsed} · Pending{" "}
              {adjustBalance.annualPending}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustBalance(null)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={adjustSaving}
                onClick={() => void saveAdjustBalance()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {adjustSaving ? "Saving…" : "Save entitlement"}
              </button>
            </div>
          </div>
        </LeaveDetailModal>
      ) : null}

      {infoRequestLeave ? (
        <RequestLeaveInformationModal
          request={
            requests.find((row) => row.id === infoRequestLeave.id) ??
            infoRequestLeave
          }
          onClose={() => setInfoRequestLeave(null)}
          onSent={(entry) => {
            recordInformationRequest(infoRequestLeave.id, entry);
            void loadLeaveData();
          }}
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

function EmptyList({ message }: { message: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm text-muted">{message}</p>
    </div>
  );
}

function RequestsTable({
  rows,
  getActions,
}: {
  rows: LeaveRequest[];
  getActions: (row: LeaveRequest) => RowActionItem[];
}) {
  if (rows.length === 0) {
    return <EmptyList message="No leave requests match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[900px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Employee</th>
            <th className="px-5 py-3 font-medium">Reference</th>
            <th className="px-5 py-3 font-medium">Type</th>
            <th className="px-5 py-3 font-medium">Dates</th>
            <th className="px-5 py-3 font-medium">Days</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className="border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar initials={row.initials} accent={row.accent} />
                  <div className="min-w-0">
                    <p className="font-semibold text-navy">{row.employeeName}</p>
                    <p className="text-xs text-muted">{row.employeeNumber}</p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-3.5 font-medium text-navy">
                {row.reference}
              </td>
              <td className="px-5 py-3.5 text-navy">{row.leaveType}</td>
              <td className="px-5 py-3.5 text-muted">
                {row.startLabel} – {row.endLabel}
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {row.businessDays}
              </td>
              <td className="px-5 py-3.5">
                <LeaveStatusPill status={row.status} />
              </td>
              <td className="px-5 py-3.5 text-right">
                <RowActionsMenu
                  aria-label={`Actions for ${row.reference}`}
                  widthClassName="w-52"
                  items={getActions(row)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BalancesTable({
  rows,
  getActions,
}: {
  rows: LeaveBalanceSummary[];
  getActions: (row: LeaveBalanceSummary) => RowActionItem[];
}) {
  if (rows.length === 0) {
    return <EmptyList message="No balance records match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[840px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Employee</th>
            <th className="px-5 py-3 font-medium">Annual left</th>
            <th className="px-5 py-3 font-medium">Sick left</th>
            <th className="px-5 py-3 font-medium">Casual left</th>
            <th className="px-5 py-3 font-medium">Pending</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const annualLeft =
              row.annualEntitled - row.annualUsed - row.annualPending;
            const sickLeft = row.sickEntitled - row.sickUsed;
            const casualLeft = row.casualEntitled - row.casualUsed;
            return (
              <tr
                key={row.id}
                className="border-t border-border transition hover:bg-surface"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar initials={row.initials} accent={row.accent} />
                    <div className="min-w-0">
                      <p className="font-semibold text-navy">{row.employeeName}</p>
                      <p className="text-xs text-muted">
                        {row.clientCompany ?? "Internal"} · {row.department}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <span className="font-semibold text-navy">{annualLeft}</span>
                  <span className="text-muted"> / {row.annualEntitled}</span>
                </td>
                <td className="px-5 py-3.5">
                  <span className="font-semibold text-navy">{sickLeft}</span>
                  <span className="text-muted"> / {row.sickEntitled}</span>
                </td>
                <td className="px-5 py-3.5">
                  <span className="font-semibold text-navy">{casualLeft}</span>
                  <span className="text-muted"> / {row.casualEntitled}</span>
                </td>
                <td className="px-5 py-3.5 font-medium text-warning">
                  {row.annualPending > 0 ? `${row.annualPending}d annual` : "—"}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <RowActionsMenu
                    aria-label={`Actions for ${row.employeeName}`}
                    widthClassName="w-52"
                    items={getActions(row)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function UpcomingTable({
  rows,
  getActions,
}: {
  rows: UpcomingLeave[];
  getActions: (row: UpcomingLeave) => RowActionItem[];
}) {
  if (rows.length === 0) {
    return <EmptyList message="No upcoming absences match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[780px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Employee</th>
            <th className="px-5 py-3 font-medium">Type</th>
            <th className="px-5 py-3 font-medium">Away</th>
            <th className="px-5 py-3 font-medium">Location</th>
            <th className="px-5 py-3 font-medium">Days</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className="border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar initials={row.initials} accent={row.accent} size="sm" />
                  <p className="font-semibold text-navy">{row.employeeName}</p>
                </div>
              </td>
              <td className="px-5 py-3.5 text-navy">{row.leaveType}</td>
              <td className="px-5 py-3.5 text-muted">
                {row.startLabel} – {row.endLabel}
              </td>
              <td className="px-5 py-3.5 text-muted">{row.workLocation}</td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {row.businessDays}
              </td>
              <td className="px-5 py-3.5 text-right">
                <RowActionsMenu
                  aria-label={`Actions for ${row.employeeName}`}
                  widthClassName="w-52"
                  items={getActions(row)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LeaveDetailModal({
  title,
  onClose,
  children,
}: {
  title: string;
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
          <h3 className="text-lg font-semibold text-navy">{title}</h3>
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
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function DetailShell({
  title,
  subtitle,
  children,
  hideHeading = false,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  hideHeading?: boolean;
}) {
  return (
    <div className="p-5 sm:p-6">
      {hideHeading ? (
        <p className="text-sm text-muted">{subtitle}</p>
      ) : (
        <>
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Details
          </p>
          <h2 className="mt-2 text-lg font-semibold text-navy">{title}</h2>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </>
      )}
      {children}
    </div>
  );
}

function RequestDetail({
  record,
  canHrAct,
  onApprove,
  onReject,
  onRequestInfo,
  onViewAttendance,
}: {
  record: LeaveRequest;
  canHrAct: boolean;
  onApprove: () => void;
  onReject: () => void;
  onRequestInfo: () => void;
  onViewAttendance: () => void;
}) {
  const informationRequests = record.informationRequests ?? [];

  return (
    <DetailShell
      title={record.reference}
      subtitle={`${record.employeeName} · ${record.leaveType}`}
      hideHeading
    >
      <div className="mt-4 flex items-center gap-3">
        <Avatar initials={record.initials} accent={record.accent} />
        <div>
          <p className="font-semibold text-navy">{record.jobTitle}</p>
          <p className="text-xs text-muted">
            {record.clientCompany ?? "Internal"} · {record.workLocation}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <LeaveStatusPill status={record.status} />
        <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
          {record.businessDays} business day{record.businessDays === 1 ? "" : "s"}
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile
          label="Dates"
          value={`${record.startLabel} – ${record.endLabel}`}
        />
        <DetailTile label="Submitted" value={record.submittedLabel} />
        <DetailTile label="Handover" value={record.handoverTo ?? "—"} />
        <DetailTile label="Reason" value={record.reason} multiline />
      </dl>

      <div className="mt-6 rounded-xl border border-border bg-surface/50 px-4 py-4">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">
          Approval chain
        </p>
        <ol className="mt-3 space-y-3">
          {record.approvalSteps.map((step) => (
            <ApprovalStepItem key={step.id} step={step} />
          ))}
        </ol>
      </div>

      {informationRequests.length > 0 ? (
        <div className="mt-6 rounded-xl border border-border bg-surface/50 px-4 py-4">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Information requests
          </p>
          <ul className="mt-3 space-y-3">
            {informationRequests.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-border bg-white px-3 py-3 text-sm"
              >
                <p className="text-xs text-muted">
                  {item.sentBy} · {item.sentAtLabel}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-navy">{item.message}</p>
                {item.conversationId ? (
                  <Link
                    href={`/messages?conversation=${item.conversationId}`}
                    className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
                  >
                    View thread in Messages
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-2">
        {canHrAct ? (
          <>
            <button
              type="button"
              onClick={onApprove}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Approve as HR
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
          onClick={onRequestInfo}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Request information
        </button>
        <button
          type="button"
          onClick={onViewAttendance}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          View in attendance
        </button>
      </div>
    </DetailShell>
  );
}

function ApprovalStepItem({ step }: { step: LeaveApprovalStep }) {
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
        {step.note ? (
          <p className="mt-1 text-xs text-navy">{step.note}</p>
        ) : null}
      </div>
    </li>
  );
}

function BalanceDetail({
  record,
  requests,
  onAdjust,
  onOpenRequest,
}: {
  record: LeaveBalanceSummary;
  requests: LeaveRequest[];
  onAdjust: () => void;
  onOpenRequest: (requestId: string) => void;
}) {
  const annualLeft =
    record.annualEntitled - record.annualUsed - record.annualPending;
  const recent = requests
    .filter((row) => row.employeeId === record.employeeId)
    .slice(0, 3);

  return (
    <DetailShell
      title={record.employeeName}
      subtitle={`${record.year} entitlements · ${record.employeeNumber}`}
      hideHeading
    >
      <div className="mt-5 grid grid-cols-3 gap-2">
        <MiniMetric label="Annual" value={`${annualLeft} left`} />
        <MiniMetric
          label="Sick"
          value={`${record.sickEntitled - record.sickUsed} left`}
        />
        <MiniMetric
          label="Casual"
          value={`${record.casualEntitled - record.casualUsed} left`}
        />
      </div>

      <dl className="mt-5 space-y-3 text-sm">
        <DetailRow
          label="Assignment"
          value={record.clientCompany ?? "Internal operations"}
        />
        <DetailRow label="Department" value={record.department} />
        <DetailRow
          label="Annual usage"
          value={`${record.annualUsed} used · ${record.annualPending} pending approval`}
        />
      </dl>

      {recent.length > 0 ? (
        <div className="mt-6">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Recent requests
          </p>
          <ul className="mt-3 space-y-2">
            {recent.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onOpenRequest(row.id)}
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-left text-sm hover:bg-surface"
                >
                <RowBetween
                  left={row.leaveType}
                  right={<LeaveStatusPill status={row.status} />}
                />
                <p className="mt-1 text-xs text-muted">
                  {row.startLabel} – {row.endLabel} · {row.businessDays}d
                </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onAdjust}
        className="mt-6 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        Adjust balance
      </button>
    </DetailShell>
  );
}

function UpcomingDetail({
  record,
  request,
  onOpenRequest,
  onViewCoverage,
}: {
  record: UpcomingLeave;
  request: LeaveRequest | null;
  onOpenRequest: () => void;
  onViewCoverage: () => void;
}) {
  return (
    <DetailShell
      title={record.employeeName}
      subtitle={`${record.leaveType} · ${record.businessDays} day${record.businessDays === 1 ? "" : "s"}`}
      hideHeading
    >
      <dl className="mt-5 space-y-3 text-sm">
        <DetailRow label="Away" value={`${record.startLabel} – ${record.endLabel}`} />
        <DetailRow label="Location" value={record.workLocation} />
        <DetailRow
          label="Client"
          value={record.clientCompany ?? "Internal"}
        />
        {request?.handoverTo ? (
          <DetailRow label="Handover" value={request.handoverTo} />
        ) : null}
      </dl>

      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onOpenRequest}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Open leave request
        </button>
        <button
          type="button"
          onClick={onViewCoverage}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          View deployments
        </button>
      </div>
    </DetailShell>
  );
}

function RowBetween({
  left,
  right,
}: {
  left: string;
  right: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-medium text-navy">{left}</span>
      {right}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-navy">{value}</dd>
    </div>
  );
}

function DetailTile({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-white px-3.5 py-3 shadow-[0_2px_8px_rgba(5,28,61,0.03)]">
      <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd
        className={`mt-1.5 text-navy ${
          multiline
            ? "text-sm font-medium leading-relaxed"
            : "text-sm font-semibold leading-snug"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-3">
      <p className="text-[11px] font-medium text-muted">{label}</p>
      <p className="mt-1 text-lg font-semibold text-navy">{value}</p>
    </div>
  );
}