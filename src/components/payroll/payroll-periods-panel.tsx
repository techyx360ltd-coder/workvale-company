"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog, Modal, PromptDialog } from "@/components/ui/modal";
import { StatCard } from "@/components/ui/stat-card";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import { PayslipView } from "@/components/payroll/payslip-view";
import {
  adjustPayrollPeriodRecord,
  approvePayrollPeriod,
  bulkUpdatePayrollPayments,
  createPayrollPeriod,
  deletePayrollPeriod,
  generatePayrollPayslips,
  emailPayrollPeriodPayslips,
  generatePayrollPeriod,
  getPayrollPayslip,
  getPayrollPeriod,
  getPayrollPeriodRecord,
  getPayrollPeriodVariance,
  listClients,
  listPayrollPeriodAudit,
  listPayrollPeriodPayslips,
  listPayrollPeriodRecords,
  listPayrollPeriods,
  lockPayrollPeriod,
  recalculatePayrollPeriodRecord,
  rejectPayrollPeriod,
  setPayrollPeriodRecordStatus,
  submitPayrollPeriod,
  updatePayrollRecordPayment,
  type ApiClient,
  type ApiPayrollPayslip,
  type ApiPayrollPeriod,
  type ApiPayrollRecord,
} from "@/lib/api";
import {
  formatAmount,
  formatAmountInput,
  formatMoney,
  toApiAmountNumber,
} from "@/lib/money";
import { toast } from "@/lib/toast";

export function PayrollPeriodsPanel() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ApiPayrollPeriod[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    review: 0,
    locked: 0,
  });
  const [compose, setCompose] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiPayrollPeriod | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const refresh = useCallback(async () => {
    const data = await listPayrollPeriods();
    setItems(data.items);
    setStats(data.stats);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load periods",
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

  function actions(row: ApiPayrollPeriod): RowActionItem[] {
    const items: RowActionItem[] = [
      {
        label: "Open",
        onClick: () => setSelectedId(row.id),
      },
    ];
    if (row.status === "draft" || row.status === "review") {
      items.push({
        label: row.generatedAt ? "Regenerate" : "Generate draft",
        onClick: async () => {
          try {
            const result = await generatePayrollPeriod(row.id);
            toast.success(
              "Draft generated",
              `${result.generated.included} included · ${result.generated.withWarnings} with warnings`,
            );
            await refresh();
            setSelectedId(row.id);
          } catch (error) {
            toast.error(
              "Generate failed",
              error instanceof Error ? error.message : "Please try again.",
            );
          }
        },
      });
      items.push({
        label: "Delete",
        tone: "danger",
        onClick: () => setDeleteTarget(row),
      });
    }
    return items;
  }

  if (selectedId) {
    return (
      <PeriodDetail
        periodId={selectedId}
        onBack={() => setSelectedId(null)}
        onChanged={refresh}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Periods" value={stats.total} hint="Period run" />
        <StatCard label="Draft" value={stats.draft} hint="Period run" />
        <StatCard
          label="In review"
          value={stats.review}
          hint="Period run"
          tone="success"
        />
        <StatCard label="Locked" value={stats.locked} hint="Period run" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Create a period, then generate draft pays from salary structures and
          attendance.
        </p>
        <button
          type="button"
          onClick={() => setCompose(true)}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          + New period
        </button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        {loading ? (
          <p className="px-5 py-10 text-sm text-muted">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyState
            variant="payroll"
            title="No payroll periods yet"
            description="Create a period to generate a draft payroll run from salary structures and attendance."
            actionLabel="+ New period"
            onAction={() => setCompose(true)}
          />
        ) : (
          <DataTable
            caption="Payroll periods"
            rows={items}
            rowKey={(row) => row.id}
            tableClassName="min-w-[920px] whitespace-nowrap"
            columns={[
              {
                id: "period",
                header: "Period",
                cell: (row) => (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedId(row.id)}
                      className="text-left font-semibold text-navy hover:text-primary"
                    >
                      {row.name}
                    </button>
                    {row.warningCount > 0 ? (
                      <p className="text-xs text-warning">
                        {row.warningCount} warning
                        {row.warningCount === 1 ? "" : "s"}
                      </p>
                    ) : null}
                  </>
                ),
              },
              {
                id: "range",
                header: "Range",
                className: "text-muted",
                cell: (row) => (
                  <>
                    {row.startDate} → {row.endDate}
                  </>
                ),
              },
              {
                id: "population",
                header: "Population",
                className: "capitalize text-navy",
                cell: (row) => row.population,
              },
              {
                id: "status",
                header: "Status",
                cell: (row) => <StatusPill status={row.status} />,
              },
              {
                id: "people",
                header: "People",
                className: "text-navy",
                cell: (row) => (
                  <>
                    {row.includedCount}/{row.employeeCount || "—"}
                  </>
                ),
              },
              {
                id: "net",
                header: "Net",
                className: "font-semibold text-navy",
                cell: (row) =>
                  row.generatedAt
                    ? formatMoney(row.totals.net, row.currency)
                    : "—",
              },
              {
                id: "actions",
                header: "Actions",
                cell: (row) => (
                  <RowActionsMenu
                    aria-label={`Actions for ${row.name}`}
                    items={actions(row)}
                  />
                ),
              },
            ]}
          />
        )}
      </section>

      {compose ? (
        <CreatePeriodModal
          onClose={() => setCompose(false)}
          onCreated={async (period) => {
            setCompose(false);
            await refresh();
            setSelectedId(period.id);
          }}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title={`Delete period “${deleteTarget.name}”?`}
          description="This permanently removes the payroll period and its draft records."
          confirmLabel="Delete"
          busyLabel="Deleting…"
          tone="danger"
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            void (async () => {
              setDeleting(true);
              try {
                await deletePayrollPeriod(deleteTarget.id);
                toast.success("Period deleted");
                if (selectedId === deleteTarget.id) setSelectedId(null);
                setDeleteTarget(null);
                await refresh();
              } catch (error) {
                toast.error(
                  "Delete failed",
                  error instanceof Error ? error.message : "Please try again.",
                );
              } finally {
                setDeleting(false);
              }
            })();
          }}
        />
      ) : null}
    </div>
  );
}

function PeriodDetail({
  periodId,
  onBack,
  onChanged,
}: {
  periodId: string;
  onBack: () => void;
  onChanged: () => Promise<void>;
}) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [period, setPeriod] = useState<ApiPayrollPeriod | null>(null);
  const [records, setRecords] = useState<ApiPayrollRecord[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    included: 0,
    skipped: 0,
    withWarnings: 0,
  });
  const [search, setSearch] = useState("");
  const [warnings, setWarnings] = useState("all");
  const [detailRecord, setDetailRecord] = useState<ApiPayrollRecord | null>(
    null,
  );
  const [variance, setVariance] = useState<{
    previous: ApiPayrollPeriod | null;
    totals: {
      currentNet: number;
      previousNet: number | null;
      deltaNet: number | null;
      deltaPercent: number | null;
    };
  } | null>(null);
  const [auditItems, setAuditItems] = useState<
    Array<{
      id: string;
      title: string;
      detail: string;
      createdAt: string;
      actorName: string | null;
    }>
  >([]);
  const [showAudit, setShowAudit] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [acting, setActing] = useState(false);
  const [payslips, setPayslips] = useState<ApiPayrollPayslip[]>([]);
  const [activePayslip, setActivePayslip] = useState<ApiPayrollPayslip | null>(
    null,
  );

  const refresh = useCallback(async () => {
    const [periodRes, recordsRes, varianceRes, auditRes, payslipRes] =
      await Promise.all([
        getPayrollPeriod(periodId),
        listPayrollPeriodRecords(periodId, {
          search: search.trim() || undefined,
          warnings: warnings === "all" ? undefined : warnings,
        }),
        getPayrollPeriodVariance(periodId).catch(() => null),
        listPayrollPeriodAudit(periodId).catch(() => ({ items: [] })),
        listPayrollPeriodPayslips(periodId).catch(() => ({
          items: [] as ApiPayrollPayslip[],
        })),
      ]);
    setPeriod(periodRes);
    setRecords(recordsRes.items);
    setStats(recordsRes.stats);
    if (varianceRes) {
      setVariance({
        previous: varianceRes.previous,
        totals: varianceRes.totals,
      });
    }
    setAuditItems(auditRes.items ?? []);
    setPayslips(payslipRes.items ?? []);
  }, [periodId, search, warnings]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load period",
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

  async function onGenerate() {
    setGenerating(true);
    try {
      const result = await generatePayrollPeriod(periodId);
      toast.success(
        "Draft generated",
        `${result.generated.included} included · ${result.generated.skipped} skipped`,
      );
      await refresh();
      await onChanged();
    } catch (error) {
      toast.error(
        "Generate failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function onSubmit() {
    setActing(true);
    try {
      await submitPayrollPeriod(periodId);
      toast.success("Submitted for approval");
      await refresh();
      await onChanged();
    } catch (error) {
      toast.error(
        "Submit failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActing(false);
    }
  }

  const [periodDialog, setPeriodDialog] = useState<
    "approve" | "reject" | "lock" | null
  >(null);

  function onApprove() {
    setPeriodDialog("approve");
  }

  async function confirmApprove(note: string) {
    setActing(true);
    try {
      await approvePayrollPeriod(periodId, {
        note: note || undefined,
      });
      toast.success("Approval recorded");
      setPeriodDialog(null);
      await refresh();
      await onChanged();
    } catch (error) {
      toast.error(
        "Approve failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActing(false);
    }
  }

  function onReject() {
    setPeriodDialog("reject");
  }

  async function confirmReject(note: string) {
    setActing(true);
    try {
      await rejectPayrollPeriod(periodId, { note });
      toast.success("Rejected — back in review");
      setPeriodDialog(null);
      await refresh();
      await onChanged();
    } catch (error) {
      toast.error(
        "Reject failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActing(false);
    }
  }

  async function onBulkPayment(status: "unpaid" | "partial" | "paid") {
    if (selectedIds.length === 0) {
      toast.error("Select at least one included employee");
      return;
    }
    setActing(true);
    try {
      const result = await bulkUpdatePayrollPayments(periodId, {
        recordIds: selectedIds,
        paymentStatus: status,
      });
      toast.success(`Marked ${result.updated} as ${status}`);
      setSelectedIds([]);
      await refresh();
      await onChanged();
    } catch (error) {
      toast.error(
        "Payment update failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActing(false);
    }
  }

  function onLock() {
    setPeriodDialog("lock");
  }

  async function confirmLock() {
    setActing(true);
    try {
      const result = await lockPayrollPeriod(periodId);
      toast.success(
        "Period locked",
        result.payslipsCreated
          ? `${result.payslipsCreated} payslip(s) created`
          : "Locked",
      );
      setPeriodDialog(null);
      await refresh();
      await onChanged();
    } catch (error) {
      toast.error(
        "Lock failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActing(false);
    }
  }

  async function onGeneratePayslips() {
    setActing(true);
    try {
      const result = await generatePayrollPayslips(periodId);
      toast.success(
        "Payslips ready",
        `${result.created} created · ${result.skipped} already existed`,
      );
      await refresh();
      await onChanged();
    } catch (error) {
      toast.error(
        "Generate payslips failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActing(false);
    }
  }

  async function onEmailPayslips() {
    setActing(true);
    try {
      const result = await emailPayrollPeriodPayslips(periodId);
      const parts = [
        `${result.queued} queued`,
        result.alreadySent ? `${result.alreadySent} already sent` : null,
        result.noEmail ? `${result.noEmail} without an email address` : null,
      ].filter(Boolean);
      toast.success("Payslip emails queued", parts.join(" · "));
    } catch (error) {
      toast.error(
        "Could not queue payslip emails",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActing(false);
    }
  }

  async function openPayslip(id: string) {
    try {
      const detail = await getPayrollPayslip(id);
      setActivePayslip(detail);
    } catch (error) {
      toast.error(
        "Unable to open payslip",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  const canEdit =
    period?.status === "draft" || period?.status === "review";
  const canPay =
    period?.status === "approved" || period?.status === "locked";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-semibold text-primary hover:underline"
          >
            ← All periods
          </button>
          <h2 className="mt-2 text-xl font-bold text-navy">
            {period?.name ?? "Period"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {period
              ? `${period.startDate} → ${period.endDate} · ${period.population}`
              : "Loading…"}
          </p>
          {period?.assignedTo ? (
            <p className="mt-1 text-sm font-medium text-primary">
              Waiting on: {period.assignedTo}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <button
              type="button"
              disabled={generating}
              onClick={() => void onGenerate()}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              {generating
                ? "Generating…"
                : period?.generatedAt
                  ? "Regenerate draft"
                  : "Generate draft"}
            </button>
          ) : null}
          {period?.status === "review" && period.generatedAt ? (
            <button
              type="button"
              disabled={acting}
              onClick={() => void onSubmit()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {acting ? "Submitting…" : "Submit for approval"}
            </button>
          ) : null}
          {period?.status === "pending_approval" ? (
            <>
              <button
                type="button"
                disabled={acting}
                onClick={() => void onReject()}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={acting}
                onClick={() => void onApprove()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Approve step
              </button>
            </>
          ) : null}
          {period?.status === "approved" ? (
            <button
              type="button"
              disabled={acting}
              onClick={() => void onLock()}
              className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              Lock & create payslips
            </button>
          ) : null}
          {period?.status === "locked" ? (
            <button
              type="button"
              disabled={acting}
              onClick={() => void onGeneratePayslips()}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              Generate missing payslips
            </button>
          ) : null}
          {period?.status === "locked" && payslips.length > 0 ? (
            <button
              type="button"
              disabled={acting}
              onClick={() => void onEmailPayslips()}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              Email payslips
            </button>
          ) : null}
        </div>
      </div>

      {period?.approvalSteps && period.approvalSteps.length > 0 ? (
        <div className="rounded-2xl border border-border bg-white px-5 py-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <p className="text-sm font-semibold text-navy">Approval workflow</p>
          <ol className="mt-3 flex flex-wrap gap-2">
            {period.approvalSteps.map((step) => (
              <li
                key={step.id}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  step.status === "current"
                    ? "bg-primary text-white"
                    : step.status === "completed"
                      ? "bg-primary-soft text-primary"
                      : step.status === "rejected"
                        ? "bg-[#fff4e5] text-warning"
                        : "bg-surface text-muted"
                }`}
              >
                {step.sortOrder}. {step.role}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {payslips.length > 0 ? (
        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h3 className="text-base font-semibold text-navy">Payslips</h3>
            <p className="mt-1 text-sm text-muted">
              Frozen snapshots for print and employee self-service.
            </p>
          </div>
          <DataTable
            caption="Payslips"
            rows={payslips}
            rowKey={(row) => row.id}
            tableClassName="min-w-[720px] whitespace-nowrap"
            columns={[
              {
                id: "number",
                header: "Number",
                className: "font-medium text-navy",
                cell: (row) => row.number,
              },
              {
                id: "employee",
                header: "Employee",
                cell: (row) => (
                  <>
                    <p className="font-semibold text-navy">
                      {row.employeeName}
                    </p>
                    <p className="text-xs text-muted">{row.employeeNumber}</p>
                  </>
                ),
              },
              {
                id: "net",
                header: "Net",
                className: "font-semibold text-navy",
                cell: (row) => formatMoney(row.netPay, row.currency),
              },
              {
                id: "actions",
                header: "Actions",
                cell: (row) => (
                  <button
                    type="button"
                    onClick={() => void openPayslip(row.id)}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    View / print
                  </button>
                ),
              },
            ]}
          />
        </section>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Included"
          value={stats.included}
          hint="Period run"
          tone="success"
        />
        <StatCard
          label="Skipped"
          value={stats.skipped}
          hint="Period run"
          tone="warning"
        />
        <StatCard
          label="Warnings"
          value={stats.withWarnings}
          hint="Period run"
          tone="warning"
        />
        <StatCard
          label="Net total"
          value={
            period?.currency
              ? formatMoney(period.totals.net ?? 0, period.currency)
              : (period?.totals.net ?? 0)
          }
          hint="Period run"
        />
      </div>

      {variance?.previous && variance.totals.deltaNet != null ? (
        <div className="rounded-2xl border border-border bg-white px-5 py-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <p className="text-sm font-semibold text-navy">
            Variance vs {variance.previous.name}
          </p>
          <p className="mt-1 text-sm text-muted">
            Previous net{" "}
            {formatMoney(
              variance.totals.previousNet ?? 0,
              period?.currency ?? "NGN",
            )}{" "}
            → current{" "}
            {formatMoney(
              variance.totals.currentNet,
              period?.currency ?? "NGN",
            )}{" "}
            (
            <span
              className={
                variance.totals.deltaNet >= 0 ? "text-primary" : "text-warning"
              }
            >
              {variance.totals.deltaNet >= 0 ? "+" : ""}
              {formatAmount(variance.totals.deltaNet)}
              {variance.totals.deltaPercent != null
                ? ` · ${variance.totals.deltaPercent}%`
                : ""}
            </span>
            )
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setShowAudit((v) => !v)}
          className="rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface"
        >
          {showAudit ? "Hide audit" : "Show audit"}
        </button>
      </div>

      {showAudit ? (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <h3 className="text-sm font-semibold text-navy">Change history</h3>
          {auditItems.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No audited changes yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {auditItems.map((item) => (
                <li key={item.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                  <p className="text-sm font-semibold text-navy">{item.title}</p>
                  <p className="text-sm text-muted">{item.detail}</p>
                  <p className="mt-1 text-xs text-muted">
                    {item.actorName ?? "System"} ·{" "}
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <div className="space-y-3 rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-5">
        <label className="relative block">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search employee"
            className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
          />
        </label>
        <CustomSelect
          label="Warnings"
          value={warnings}
          onChange={setWarnings}
          options={[
            { value: "all", label: "All records" },
            { value: "yes", label: "With warnings" },
            { value: "no", label: "No warnings" },
          ]}
        />
        {canPay ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={acting || selectedIds.length === 0}
              onClick={() => void onBulkPayment("paid")}
              className="rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              Mark paid ({selectedIds.length})
            </button>
            <button
              type="button"
              disabled={acting || selectedIds.length === 0}
              onClick={() => void onBulkPayment("partial")}
              className="rounded-xl border border-border px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              Mark partial
            </button>
            <button
              type="button"
              disabled={acting || selectedIds.length === 0}
              onClick={() => void onBulkPayment("unpaid")}
              className="rounded-xl border border-border px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              Mark unpaid
            </button>
          </div>
        ) : null}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        {loading ? (
          <p className="px-5 py-10 text-sm text-muted">Loading…</p>
        ) : !period?.generatedAt ? (
          <p className="px-5 py-10 text-sm text-muted">
            This period has no draft yet. Generate to pull structures and
            attendance.
          </p>
        ) : records.length === 0 ? (
          <p className="px-5 py-10 text-sm text-muted">No records match.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[1040px] w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                <tr>
                  {canPay ? (
                    <th className="px-5 py-3 font-medium">
                      <input
                        type="checkbox"
                        checked={
                          records.filter((r) => r.status === "included")
                            .length > 0 &&
                          records
                            .filter((r) => r.status === "included")
                            .every((r) => selectedIds.includes(r.id))
                        }
                        onChange={(event) => {
                          if (event.target.checked) {
                            setSelectedIds(
                              records
                                .filter((r) => r.status === "included")
                                .map((r) => r.id),
                            );
                          } else {
                            setSelectedIds([]);
                          }
                        }}
                      />
                    </th>
                  ) : null}
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Payment</th>
                  <th className="px-5 py-3 font-medium">Net</th>
                  <th className="px-5 py-3 font-medium">Warnings</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    {canPay ? (
                      <td className="px-5 py-3.5">
                        {row.status === "included" ? (
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(row.id)}
                            onChange={(event) => {
                              setSelectedIds((current) =>
                                event.target.checked
                                  ? [...current, row.id]
                                  : current.filter((id) => id !== row.id),
                              );
                            }}
                          />
                        ) : null}
                      </td>
                    ) : null}
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy">
                        {row.employeeName}
                      </p>
                      <p className="text-xs text-muted">
                        {row.employeeNumber}
                        {row.payType ? ` · ${row.payType}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 capitalize text-navy">
                      {row.status}
                    </td>
                    <td className="px-5 py-3.5 capitalize text-navy">
                      {row.paymentStatus ?? "unpaid"}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-navy">
                      {formatAmount(row.netPay)}
                    </td>
                    <td className="px-5 py-3.5">
                      {row.warningCount > 0 ? (
                        <span className="text-xs font-semibold text-warning">
                          {row.warningCount}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const detail = await getPayrollPeriodRecord(
                              periodId,
                              row.id,
                            );
                            setDetailRecord(detail);
                          } catch (error) {
                            toast.error(
                              "Unable to open record",
                              error instanceof Error
                                ? error.message
                                : "Please try again.",
                            );
                          }
                        }}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {detailRecord ? (
        <RecordDetailModal
          periodId={periodId}
          editable={canEdit}
          payable={canPay}
          record={detailRecord}
          onClose={() => setDetailRecord(null)}
          onChanged={async () => {
            await refresh();
            await onChanged();
            if (detailRecord) {
              const updated = await getPayrollPeriodRecord(
                periodId,
                detailRecord.id,
              );
              setDetailRecord(updated);
            }
          }}
        />
      ) : null}

      {activePayslip ? (
        <PayslipView
          payslip={activePayslip}
          onClose={() => setActivePayslip(null)}
        />
      ) : null}

      {periodDialog === "approve" ? (
        <PromptDialog
          title="Approve payroll period"
          label="Approval note (optional)"
          placeholder="Add an optional note for the audit trail…"
          confirmLabel="Approve"
          busyLabel="Approving…"
          busy={acting}
          onCancel={() => setPeriodDialog(null)}
          onConfirm={(note) => void confirmApprove(note)}
        />
      ) : null}

      {periodDialog === "reject" ? (
        <PromptDialog
          title="Reject payroll period"
          description="This returns the period to review so adjustments can be made."
          label="Rejection reason"
          placeholder="Explain why this period is being rejected…"
          confirmLabel="Reject"
          busyLabel="Rejecting…"
          tone="danger"
          required
          minLength={3}
          busy={acting}
          onCancel={() => setPeriodDialog(null)}
          onConfirm={(note) => void confirmReject(note)}
        />
      ) : null}

      {periodDialog === "lock" ? (
        <ConfirmDialog
          title="Lock this payroll period?"
          description="Payslips will be frozen and payroll lines can no longer be edited."
          confirmLabel="Lock period"
          busyLabel="Locking…"
          tone="danger"
          busy={acting}
          onCancel={() => setPeriodDialog(null)}
          onConfirm={() => void confirmLock()}
        />
      ) : null}
    </div>
  );
}

function CreatePeriodModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (period: ApiPayrollPeriod) => Promise<void>;
}) {
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const monthEndDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const monthEnd = `${monthEndDate.getFullYear()}-${String(monthEndDate.getMonth() + 1).padStart(2, "0")}-${String(monthEndDate.getDate()).padStart(2, "0")}`;
  const defaultName = now.toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
  });

  const formId = useId();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(defaultName);
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(monthEnd);
  const [population, setPopulation] = useState("all");
  const [clientId, setClientId] = useState("all");
  const [notes, setNotes] = useState("");
  const [clients, setClients] = useState<ApiClient[]>([]);

  useEffect(() => {
    void listClients("active")
      .then((data) => setClients(Array.isArray(data) ? data : []))
      .catch(() => setClients([]));
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const period = await createPayrollPeriod({
        name: name.trim(),
        startDate,
        endDate,
        population: population as "all" | "internal" | "outsourced",
        clientId: clientId === "all" ? null : clientId,
        notes: notes.trim() || undefined,
      });
      toast.success("Period created");
      await onCreated(period);
    } catch (error) {
      toast.error(
        "Unable to create period",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="New payroll period"
      description="Set the date range and who should be included when you generate."
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Creating…" : "Create period"}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => void onSubmit(event)}
        className="space-y-3"
      >
        <label className="block text-sm font-medium text-navy">
          Name
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={fieldClass()}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-navy">
            Start
            <input
              required
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className={fieldClass()}
            />
          </label>
          <label className="block text-sm font-medium text-navy">
            End
            <input
              required
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className={fieldClass()}
            />
          </label>
        </div>
        <CustomSelect
          label="Population"
          value={population}
          onChange={setPopulation}
          options={[
            { value: "all", label: "All employees" },
            { value: "internal", label: "Internal only" },
            { value: "outsourced", label: "Outsourced only" },
          ]}
        />
        <CustomSelect
          label="Client filter (optional)"
          value={clientId}
          onChange={setClientId}
          options={[
            { value: "all", label: "All clients" },
            ...clients.map((client) => ({
              value: client.id,
              label: client.name,
            })),
          ]}
        />
        <label className="block text-sm font-medium text-navy">
          Notes
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </label>
      </form>
    </Modal>
  );
}

function RecordDetailModal({
  periodId,
  record,
  editable,
  payable,
  onClose,
  onChanged,
}: {
  periodId: string;
  record: ApiPayrollRecord;
  editable: boolean;
  payable: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [lineDraft, setLineDraft] = useState(
    () =>
      (record.lines ?? []).map((line) => ({
        ...line,
        amountText: formatAmountInput(String(line.amount)),
      })),
  );

  useEffect(() => {
    setLineDraft(
      (record.lines ?? []).map((line) => ({
        ...line,
        amountText: formatAmountInput(String(line.amount)),
      })),
    );
    setEditing(false);
    setReason("");
  }, [record]);

  async function saveAdjust() {
    if (reason.trim().length < 3) {
      toast.error("Reason required", "Explain why this record was changed.");
      return;
    }
    setSaving(true);
    try {
      await adjustPayrollPeriodRecord(periodId, record.id, {
        reason: reason.trim(),
        lines: lineDraft.map((line) => ({
          componentId: line.componentId,
          code: line.code,
          name: line.name,
          kind: line.kind,
          amount: toApiAmountNumber(line.amountText) || 0,
          source: line.source === "adjustment" ? "adjustment" : line.source,
        })),
      });
      toast.success("Record adjusted");
      await onChanged();
      setEditing(false);
      setReason("");
    } catch (error) {
      toast.error(
        "Adjust failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const [toggleReasonOpen, setToggleReasonOpen] = useState(false);

  function toggleStatus() {
    setToggleReasonOpen(true);
  }

  async function confirmToggleStatus(promptReason: string) {
    const next = record.status === "excluded" ? "included" : "excluded";
    setSaving(true);
    try {
      await setPayrollPeriodRecordStatus(periodId, record.id, {
        status: next,
        reason: promptReason,
      });
      toast.success(next === "excluded" ? "Excluded" : "Included");
      setToggleReasonOpen(false);
      await onChanged();
    } catch (error) {
      toast.error(
        "Status update failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function recalc() {
    setSaving(true);
    try {
      await recalculatePayrollPeriodRecord(periodId, record.id);
      toast.success("Recalculated from structure & attendance");
      await onChanged();
    } catch (error) {
      toast.error(
        "Recalculate failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function addAdjustmentLine() {
    setLineDraft((current) => [
      ...current,
      {
        componentId: null,
        code: `adj_${current.length + 1}`,
        name: "One-off adjustment",
        kind: "earning" as const,
        amount: 0,
        source: "adjustment",
        amountText: "0.00",
      },
    ]);
    setEditing(true);
  }

  return (
    <Modal
      title={record.employeeName}
      description={`${record.employeeNumber} · ${record.status} · Net ${formatMoney(record.netPay, record.currency)}`}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Close
          </button>
          {editable ? (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => void toggleStatus()}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                {record.status === "excluded" ? "Include" : "Exclude"}
              </button>
              {record.status !== "excluded" ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void recalc()}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                >
                  Recalculate
                </button>
              ) : null}
              {editing ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveAdjust()}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              ) : record.status !== "excluded" ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Edit lines
                </button>
              ) : null}
            </>
          ) : null}
        </>
      }
    >
      {record.adjustmentReason ? (
        <p className="mt-2 text-xs text-muted">
          Last change: {record.adjustmentReason}
          {record.adjustedAt
            ? ` · ${new Date(record.adjustedAt).toLocaleString()}`
            : ""}
        </p>
      ) : null}
      {record.warnings.length > 0 ? (
        <ul className="mt-3 space-y-1 rounded-xl bg-[#fff4e5] px-3 py-2 text-sm text-warning">
          {record.warnings.map((warning) => (
            <li key={warning}>• {warning}</li>
          ))}
        </ul>
      ) : null}
      {record.attendanceSummary ? (
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <Meta
            label="Present"
            value={String(record.attendanceSummary.presentDays)}
          />
          <Meta
            label="Absent"
            value={String(record.attendanceSummary.absentDays)}
          />
          <Meta
            label="Unpaid days"
            value={String(record.attendanceSummary.unpaidDays)}
          />
          <Meta
            label="OT hours"
            value={String(record.attendanceSummary.overtimeHours)}
          />
        </div>
      ) : null}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Lines
          </p>
          {editable && record.status !== "excluded" ? (
            <button
              type="button"
              onClick={addAdjustmentLine}
              className="text-xs font-semibold text-primary hover:underline"
            >
              + Adjustment
            </button>
          ) : null}
        </div>
        {lineDraft.map((line, index) => (
          <div
            key={`${line.code}-${index}`}
            className="flex items-center justify-between gap-3 border-t border-border py-2 text-sm"
          >
            <div className="min-w-0 flex-1">
              {editing ? (
                <div className="space-y-1">
                  <input
                    value={line.name}
                    onChange={(event) =>
                      setLineDraft((current) =>
                        current.map((item, i) =>
                          i === index
                            ? { ...item, name: event.target.value }
                            : item,
                        ),
                      )
                    }
                    className="h-9 w-full rounded-lg border border-border px-2 text-sm"
                  />
                  <select
                    value={line.kind}
                    onChange={(event) =>
                      setLineDraft((current) =>
                        current.map((item, i) =>
                          i === index
                            ? {
                                ...item,
                                kind: event.target.value as
                                  | "earning"
                                  | "deduction",
                              }
                            : item,
                        ),
                      )
                    }
                    className="h-9 rounded-lg border border-border px-2 text-xs"
                  >
                    <option value="earning">Earning</option>
                    <option value="deduction">Deduction</option>
                  </select>
                </div>
              ) : (
                <>
                  <p className="font-medium text-navy">{line.name}</p>
                  <p className="text-xs capitalize text-muted">
                    {line.kind} · {line.source}
                  </p>
                </>
              )}
            </div>
            {editing ? (
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={line.amountText}
                placeholder="0.00"
                onChange={(event) =>
                  setLineDraft((current) =>
                    current.map((item, i) =>
                      i === index
                        ? {
                            ...item,
                            amountText: formatAmountInput(event.target.value),
                          }
                        : item,
                    ),
                  )
                }
                onBlur={() => {
                  const normalized = toApiAmountNumber(line.amountText);
                  if (normalized == null) return;
                  setLineDraft((current) =>
                    current.map((item, i) =>
                      i === index
                        ? {
                            ...item,
                            amountText: formatAmountInput(
                              normalized.toFixed(2),
                            ),
                          }
                        : item,
                    ),
                  );
                }}
                className="h-9 w-32 rounded-lg border border-border px-2 text-right text-sm"
              />
            ) : (
              <p className="font-semibold text-navy">
                {formatAmount(line.amount)}
              </p>
            )}
          </div>
        ))}
      </div>

      {editing ? (
        <label className="mt-4 block text-sm font-medium text-navy">
          Reason for change
          <textarea
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            placeholder="e.g. Corrected housing allowance after client confirmation"
          />
        </label>
      ) : null}

      {payable && record.status === "included" ? (
        <div className="mt-4">
          <CustomSelect
            label="Payment status"
            value={record.paymentStatus ?? "unpaid"}
            onChange={(value) => {
              void (async () => {
                setSaving(true);
                try {
                  await updatePayrollRecordPayment(periodId, record.id, {
                    paymentStatus: value as "unpaid" | "partial" | "paid",
                  });
                  toast.success(`Marked ${value}`);
                  await onChanged();
                } catch (error) {
                  toast.error(
                    "Payment update failed",
                    error instanceof Error
                      ? error.message
                      : "Please try again.",
                  );
                } finally {
                  setSaving(false);
                }
              })();
            }}
            options={[
              { value: "unpaid", label: "Unpaid" },
              { value: "partial", label: "Partial" },
              { value: "paid", label: "Paid" },
            ]}
          />
        </div>
      ) : null}
      {toggleReasonOpen ? (
        <PromptDialog
          title={
            record.status === "excluded"
              ? "Include employee in run"
              : "Exclude employee from run"
          }
          label={
            record.status === "excluded"
              ? "Reason for including this employee again"
              : "Reason for excluding this employee from the run"
          }
          placeholder="Enter a brief reason (at least 3 characters)…"
          confirmLabel={record.status === "excluded" ? "Include" : "Exclude"}
          busyLabel="Updating…"
          tone={record.status === "excluded" ? "primary" : "danger"}
          required
          minLength={3}
          busy={saving}
          onCancel={() => setToggleReasonOpen(false)}
          onConfirm={(reason) => void confirmToggleStatus(reason)}
        />
      ) : null}
    </Modal>
  );
}

function StatusPill({ status }: { status: string }) {
  const className =
    status === "review"
      ? "bg-primary-soft text-primary"
      : status === "pending_approval"
        ? "bg-[#fff4e5] text-warning"
        : status === "locked"
          ? "bg-navy text-white"
          : status === "approved"
            ? "bg-[#e8f7ef] text-[#1b7a45]"
            : "bg-surface text-muted";
  const label = status.replaceAll("_", " ");
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${className}`}
    >
      {label}
    </span>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-semibold text-navy">{value}</p>
    </div>
  );
}

function fieldClass() {
  return "mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}
