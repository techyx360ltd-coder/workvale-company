"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import {
  bulkUpdatePayrollPayments,
  getPayablesOverview,
  getReceivablesOverview,
  listClients,
  markExpenseClaimPaid,
  markExpenseClaimsPaidBulk,
  refreshClientBillingOverdue,
  type ApiClient,
  type ApiClientInvoice,
  type ApiPayablesExpenseItem,
  type ApiPayablesOverview,
  type ApiPayablesPayrollPeriod,
  type ApiReceivablesAgingRow,
  type ApiReceivablesOverview,
  type ApiReceivablesPayment,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";

type ModeId = "receivables" | "payables";
type ReceivablesTabId = "aging" | "open" | "payments";
type PayablesTabId = "expenses" | "payroll";

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

function formatDateLabel(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function methodLabel(method: string) {
  return method.replaceAll("_", " ");
}

function kindLabel(kind: string) {
  return kind === "company" ? "Company expense" : "Staff reimbursement";
}

export function PaymentsReceivablesPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [mode, setMode] = useState<ModeId>("receivables");
  const [receivablesTab, setReceivablesTab] =
    useState<ReceivablesTabId>("aging");
  const [payablesTab, setPayablesTab] = useState<PayablesTabId>("expenses");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [receivables, setReceivables] = useState<ApiReceivablesOverview | null>(
    null,
  );
  const [payables, setPayables] = useState<ApiPayablesOverview | null>(null);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [clientId, setClientId] = useState("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedExpenseIds, setSelectedExpenseIds] = useState<string[]>([]);

  const loadReceivables = useCallback(async () => {
    const result = await getReceivablesOverview({
      clientId: clientId !== "all" ? clientId : undefined,
      search: appliedSearch.trim() || undefined,
      from: from || undefined,
      to: to || undefined,
    });
    setReceivables(result);
  }, [appliedSearch, clientId, from, to]);

  const loadPayables = useCallback(async () => {
    const result = await getPayablesOverview();
    setPayables(result);
    setSelectedExpenseIds([]);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === "receivables") {
        await loadReceivables();
      } else {
        await loadPayables();
      }
    } catch (error) {
      toast.error(
        mode === "receivables"
          ? "Unable to load receivables"
          : "Unable to load payables",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [loadPayables, loadReceivables, mode]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void listClients()
      .then((items) => setClients(items))
      .catch(() => setClients([]));
  }, []);

  const receivablesCurrency = receivables?.summary.currency ?? "NGN";
  const payablesCurrency = payables?.summary.currency ?? "NGN";

  const receivablesCards = useMemo(() => {
    const summary = receivables?.summary;
    return [
      {
        label: "Outstanding",
        value: formatMoney(summary?.outstanding ?? 0, receivablesCurrency),
        hint: "Open balances",
        tone: "muted" as const,
      },
      {
        label: "Overdue",
        value: formatMoney(summary?.overdue ?? 0, receivablesCurrency),
        hint: "Past due date",
        tone: "warning" as const,
      },
      {
        label: "Collected this month",
        value: formatMoney(summary?.collectedMonth ?? 0, receivablesCurrency),
        hint: summary?.asOf
          ? `As of ${formatDateLabel(summary.asOf)}`
          : "This month",
        tone: "success" as const,
      },
      {
        label: "Open invoices",
        value: String(summary?.openInvoices ?? 0),
        hint: "With balance due",
        tone: "muted" as const,
      },
    ];
  }, [receivables?.summary, receivablesCurrency]);

  const payablesCards = useMemo(() => {
    const summary = payables?.summary;
    return [
      {
        label: "Total due out",
        value: formatMoney(summary?.totalDue ?? 0, payablesCurrency),
        hint: "Expenses + payroll",
        tone: "muted" as const,
      },
      {
        label: "Expenses to pay",
        value: formatMoney(summary?.expensesDue ?? 0, payablesCurrency),
        hint: `${summary?.expensesCount ?? 0} approved`,
        tone: "warning" as const,
      },
      {
        label: "Payroll to pay",
        value: formatMoney(summary?.payrollDue ?? 0, payablesCurrency),
        hint: `${summary?.payrollUnpaidRecords ?? 0} records`,
        tone: "warning" as const,
      },
      {
        label: "Payroll periods",
        value: String(summary?.payrollPeriods ?? 0),
        hint: "With unpaid staff",
        tone: "muted" as const,
      },
    ];
  }, [payables?.summary, payablesCurrency]);

  async function refreshOverdue() {
    setRefreshing(true);
    try {
      const result = await refreshClientBillingOverdue();
      toast.success(
        "Overdue refreshed",
        `${result.markedOverdue} marked · ${result.clearedOverdue} cleared`,
      );
      await loadReceivables();
    } catch (error) {
      toast.error(
        "Unable to refresh overdue",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  function openInvoice(invoiceId: string) {
    router.push(
      `/client-invoicing?invoiceId=${encodeURIComponent(invoiceId)}`,
    );
  }

  function openClient(clientIdValue: string) {
    router.push(
      `/client-invoicing?clientId=${encodeURIComponent(clientIdValue)}`,
    );
  }

  async function payExpense(id: string) {
    setActingId(id);
    try {
      await markExpenseClaimPaid(id);
      toast.success("Expense marked paid");
      await loadPayables();
    } catch (error) {
      toast.error(
        "Unable to mark paid",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActingId(null);
    }
  }

  async function paySelectedExpenses() {
    if (selectedExpenseIds.length === 0) return;
    setActingId("expenses-bulk");
    try {
      const result = await markExpenseClaimsPaidBulk(selectedExpenseIds);
      toast.success(
        "Expenses marked paid",
        `${result.updated} claim${result.updated === 1 ? "" : "s"} closed.`,
      );
      await loadPayables();
    } catch (error) {
      toast.error(
        "Unable to mark expenses paid",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActingId(null);
    }
  }

  async function payPayrollPeriod(
    period: ApiPayablesPayrollPeriod,
    scope: "unpaid" | "all",
  ) {
    const recordIds =
      scope === "unpaid" ? period.unpaidRecordIds : period.payableRecordIds;
    if (recordIds.length === 0) {
      toast.info("Nothing to pay", "No matching unpaid payroll records.");
      return;
    }
    setActingId(period.id);
    try {
      const result = await bulkUpdatePayrollPayments(period.id, {
        recordIds,
        paymentStatus: "paid",
        paymentNote: "Marked paid from Payments & Receivables",
      });
      toast.success(
        "Payroll marked paid",
        `${result.updated} record${result.updated === 1 ? "" : "s"} updated.`,
      );
      await loadPayables();
    } catch (error) {
      toast.error(
        "Unable to update payroll payments",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setActingId(null);
    }
  }

  const cards = mode === "receivables" ? receivablesCards : payablesCards;

  return (
    <>
      <Topbar
        breadcrumb="Payroll & Finance / Payments & Receivables"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Payments & Receivables
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Collect from clients, then pay out approved expenses and payroll
              from one place.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            <Link
              href={mode === "payables" ? "/expenses" : "/client-invoicing"}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              {mode === "payables" ? "Expenses" : "Client invoicing"}
            </Link>
            {mode === "receivables" ? (
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void refreshOverdue()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {refreshing ? "Refreshing…" : "Refresh overdue"}
              </button>
            ) : (
              <Link
                href="/payroll"
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Open payroll
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "receivables", label: "Receivables" },
              { id: "payables", label: "Payables / payouts" },
            ] as const
          ).map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setMode(entry.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                mode === entry.id
                  ? "bg-primary text-white"
                  : "border border-border bg-white text-navy hover:bg-surface"
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((card) => (
            <StatCard key={card.label} {...card} />
          ))}
        </div>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="space-y-3 border-b border-border px-4 py-4 sm:px-5">
            {mode === "receivables" ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "aging", label: "Aging by client" },
                      { id: "open", label: "Open invoices" },
                      { id: "payments", label: "Recent payments" },
                    ] as const
                  ).map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setReceivablesTab(entry.id)}
                      className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                        receivablesTab === entry.id
                          ? "bg-primary text-white"
                          : "border border-border bg-white text-navy hover:bg-surface"
                      }`}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>

                <label className="relative block">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        setAppliedSearch(search.trim());
                      }
                    }}
                    placeholder="Search client, invoice, or payment reference"
                    className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <CustomSelect
                    label="Client"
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
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
                      Payments from
                    </span>
                    <input
                      type="date"
                      value={from}
                      onChange={(event) => setFrom(event.target.value)}
                      className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
                      Payments to
                    </span>
                    <input
                      type="date"
                      value={to}
                      onChange={(event) => setTo(event.target.value)}
                      className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => setAppliedSearch(search.trim())}
                      className="h-11 w-full rounded-xl border border-border px-4 text-sm font-semibold text-navy hover:bg-surface"
                    >
                      Apply filters
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "expenses", label: "Expense payouts" },
                      { id: "payroll", label: "Payroll payouts" },
                    ] as const
                  ).map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setPayablesTab(entry.id)}
                      className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                        payablesTab === entry.id
                          ? "bg-primary text-white"
                          : "border border-border bg-white text-navy hover:bg-surface"
                      }`}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
                {payablesTab === "expenses" && selectedExpenseIds.length > 0 ? (
                  <button
                    type="button"
                    disabled={actingId === "expenses-bulk"}
                    onClick={() => void paySelectedExpenses()}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                  >
                    {actingId === "expenses-bulk"
                      ? "Marking…"
                      : `Mark ${selectedExpenseIds.length} paid`}
                  </button>
                ) : null}
              </div>
            )}
          </div>

          {loading ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-muted">
                {mode === "receivables"
                  ? "Loading receivables…"
                  : "Loading payables…"}
              </p>
            </div>
          ) : mode === "receivables" ? (
            receivablesTab === "aging" ? (
              <AgingTable
                rows={receivables?.aging ?? []}
                currency={receivablesCurrency}
                onOpenClient={openClient}
                onGoInvoicing={() => router.push("/client-invoicing")}
              />
            ) : receivablesTab === "open" ? (
              <OpenInvoicesTable
                rows={receivables?.openInvoices ?? []}
                onOpenInvoice={openInvoice}
              />
            ) : (
              <PaymentsTable
                rows={receivables?.recentPayments ?? []}
                onOpenInvoice={openInvoice}
              />
            )
          ) : payablesTab === "expenses" ? (
            <ExpensePayoutsTable
              rows={payables?.expenses ?? []}
              selectedIds={selectedExpenseIds}
              actingId={actingId}
              onToggle={(id) =>
                setSelectedExpenseIds((prev) =>
                  prev.includes(id)
                    ? prev.filter((row) => row !== id)
                    : [...prev, id],
                )
              }
              onToggleAll={(ids) =>
                setSelectedExpenseIds((prev) =>
                  prev.length === ids.length ? [] : ids,
                )
              }
              onPay={(id) => void payExpense(id)}
              onOpenExpenses={() => router.push("/expenses")}
            />
          ) : (
            <PayrollPayoutsList
              periods={payables?.payrollPeriods ?? []}
              actingId={actingId}
              onPayPeriod={(period, scope) =>
                void payPayrollPeriod(period, scope)
              }
              onOpenPayroll={() => router.push("/payroll")}
            />
          )}
        </section>
      </div>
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

function AgingTable({
  rows,
  currency,
  onOpenClient,
  onGoInvoicing,
}: {
  rows: ApiReceivablesAgingRow[];
  currency: string;
  onOpenClient: (clientId: string) => void;
  onGoInvoicing: () => void;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        variant="billing"
        title="No outstanding balances"
        description="Issued invoices with a balance due will appear here by client aging bucket."
        actionLabel="Go to client invoicing"
        onAction={onGoInvoicing}
      />
    );
  }

  return (
    <div className="max-h-[36rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[980px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Client</th>
            <th className="px-5 py-3 font-medium">Current</th>
            <th className="px-5 py-3 font-medium">1–30</th>
            <th className="px-5 py-3 font-medium">31–60</th>
            <th className="px-5 py-3 font-medium">61–90</th>
            <th className="px-5 py-3 font-medium">90+</th>
            <th className="px-5 py-3 font-medium">Total</th>
            <th className="px-5 py-3 font-medium">Invoices</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.clientId}
              onClick={() => onOpenClient(row.clientId)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <p className="font-semibold text-navy">{row.clientName}</p>
                <p className="text-xs text-muted">
                  Oldest due {formatDateLabel(row.oldestDueDate)}
                </p>
              </td>
              <td className="px-5 py-3.5 text-navy">
                {formatMoney(row.current, currency)}
              </td>
              <td className="px-5 py-3.5 text-navy">
                {formatMoney(row.days1to30, currency)}
              </td>
              <td className="px-5 py-3.5 text-navy">
                {formatMoney(row.days31to60, currency)}
              </td>
              <td className="px-5 py-3.5 text-navy">
                {formatMoney(row.days61to90, currency)}
              </td>
              <td className="px-5 py-3.5 text-navy">
                {formatMoney(row.days90plus, currency)}
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {formatMoney(row.total, currency)}
              </td>
              <td className="px-5 py-3.5 text-muted">{row.invoiceCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OpenInvoicesTable({
  rows,
  onOpenInvoice,
}: {
  rows: ApiClientInvoice[];
  onOpenInvoice: (invoiceId: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        variant="invoice"
        title="No open invoices"
        description="Issued invoices with a remaining balance will show here for collection."
      />
    );
  }

  return (
    <div className="max-h-[36rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[960px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Invoice</th>
            <th className="px-5 py-3 font-medium">Client</th>
            <th className="px-5 py-3 font-medium">Due</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 font-medium">Total</th>
            <th className="px-5 py-3 font-medium">Balance</th>
            <th className="px-5 py-3 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onOpenInvoice(row.id)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5 font-semibold text-navy">
                {row.invoiceNumber}
              </td>
              <td className="px-5 py-3.5 text-navy">
                {row.clientName ?? "—"}
              </td>
              <td className="px-5 py-3.5 text-muted">
                {formatDateLabel(row.dueDate)}
              </td>
              <td className="px-5 py-3.5">
                <StatusPill status={row.status} />
              </td>
              <td className="px-5 py-3.5 text-navy">
                {formatMoney(row.totalAmount, row.currency)}
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {formatMoney(row.balanceDue, row.currency)}
              </td>
              <td className="px-5 py-3.5 text-right">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenInvoice(row.id);
                  }}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Record payment
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PaymentsTable({
  rows,
  onOpenInvoice,
}: {
  rows: ApiReceivablesPayment[];
  onOpenInvoice: (invoiceId: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        variant="billing"
        title="No payments recorded yet"
        description="Payments recorded on issued invoices will appear in this ledger."
      />
    );
  }

  return (
    <div className="max-h-[36rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[920px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Paid on</th>
            <th className="px-5 py-3 font-medium">Client</th>
            <th className="px-5 py-3 font-medium">Invoice</th>
            <th className="px-5 py-3 font-medium">Method</th>
            <th className="px-5 py-3 font-medium">Reference</th>
            <th className="px-5 py-3 font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onOpenInvoice(row.invoiceId)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5 text-muted">
                {formatDateLabel(row.paidAt)}
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {row.clientName ?? "—"}
              </td>
              <td className="px-5 py-3.5 text-navy">
                {row.invoiceNumber ?? "—"}
              </td>
              <td className="px-5 py-3.5 capitalize text-muted">
                {methodLabel(row.method)}
              </td>
              <td className="px-5 py-3.5 text-muted">
                {row.reference || "—"}
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {formatMoney(row.amount, row.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExpensePayoutsTable({
  rows,
  selectedIds,
  actingId,
  onToggle,
  onToggleAll,
  onPay,
  onOpenExpenses,
}: {
  rows: ApiPayablesExpenseItem[];
  selectedIds: string[];
  actingId: string | null;
  onToggle: (id: string) => void;
  onToggleAll: (ids: string[]) => void;
  onPay: (id: string) => void;
  onOpenExpenses: () => void;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        variant="billing"
        title="No approved expenses to pay"
        description="Approved reimbursements and company expenses waiting for payout will appear here."
        actionLabel="Open expenses"
        onAction={onOpenExpenses}
      />
    );
  }

  const allIds = rows.map((row) => row.id);
  const allSelected = selectedIds.length === allIds.length;

  return (
    <div className="max-h-[36rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[980px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => onToggleAll(allIds)}
                className="h-4 w-4 rounded border-border text-primary"
                aria-label="Select all expenses"
              />
            </th>
            <th className="px-5 py-3 font-medium">Reference</th>
            <th className="px-5 py-3 font-medium">For</th>
            <th className="px-5 py-3 font-medium">Type</th>
            <th className="px-5 py-3 font-medium">Category</th>
            <th className="px-5 py-3 font-medium">Date</th>
            <th className="px-5 py-3 font-medium">Amount</th>
            <th className="px-5 py-3 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-border">
              <td className="px-5 py-3.5">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(row.id)}
                  onChange={() => onToggle(row.id)}
                  className="h-4 w-4 rounded border-border text-primary"
                  aria-label={`Select ${row.reference}`}
                />
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {row.reference}
              </td>
              <td className="px-5 py-3.5">
                <p className="font-semibold text-navy">{row.employeeName}</p>
                <p className="text-xs text-muted">{row.employeeNumber}</p>
              </td>
              <td className="px-5 py-3.5 text-navy">{kindLabel(row.kind)}</td>
              <td className="px-5 py-3.5 capitalize text-muted">
                {row.category.replaceAll("_", " ")}
              </td>
              <td className="px-5 py-3.5 text-muted">
                {formatDateLabel(row.expenseDate)}
              </td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {formatMoney(row.amount, row.currency)}
              </td>
              <td className="px-5 py-3.5 text-right">
                <button
                  type="button"
                  disabled={actingId === row.id}
                  onClick={() => onPay(row.id)}
                  className="text-sm font-semibold text-primary hover:underline disabled:opacity-60"
                >
                  {actingId === row.id
                    ? "Paying…"
                    : row.kind === "company"
                      ? "Mark settled"
                      : "Mark paid"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PayrollPayoutsList({
  periods,
  actingId,
  onPayPeriod,
  onOpenPayroll,
}: {
  periods: ApiPayablesPayrollPeriod[];
  actingId: string | null;
  onPayPeriod: (
    period: ApiPayablesPayrollPeriod,
    scope: "unpaid" | "all",
  ) => void;
  onOpenPayroll: () => void;
}) {
  if (periods.length === 0) {
    return (
      <EmptyState
        variant="payroll"
        title="No payroll waiting for payout"
        description="Approved or locked payroll periods with unpaid staff records will show here."
        actionLabel="Open payroll"
        onAction={onOpenPayroll}
      />
    );
  }

  return (
    <div className="max-h-[36rem] space-y-4 overflow-auto px-4 py-4 sm:px-5">
      {periods.map((period) => (
        <article
          key={period.id}
          className="rounded-2xl border border-border bg-surface/40 p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-navy">{period.name}</h3>
              <p className="mt-1 text-sm text-muted">
                {formatDateLabel(period.startDate)} –{" "}
                {formatDateLabel(period.endDate)} ·{" "}
                <span className="capitalize">{statusLabel(period.status)}</span>
              </p>
              <p className="mt-2 text-sm text-navy">
                {period.unpaidCount} unpaid · {period.partialCount} partial ·{" "}
                <span className="font-semibold">
                  {formatMoney(period.unpaidTotal, period.currency)}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={actingId === period.id || period.unpaidCount === 0}
                onClick={() => onPayPeriod(period, "unpaid")}
                className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {actingId === period.id ? "Updating…" : "Mark unpaid as paid"}
              </button>
              <button
                type="button"
                disabled={
                  actingId === period.id || period.payableRecordIds.length === 0
                }
                onClick={() => onPayPeriod(period, "all")}
                className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-white disabled:opacity-60"
              >
                Mark all payable
              </button>
              <Link
                href="/payroll"
                className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-white"
              >
                Open period
              </Link>
            </div>
          </div>

          {period.records.length > 0 ? (
            <div className="mt-4 overflow-auto rounded-xl border border-border bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Employee</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Net pay</th>
                  </tr>
                </thead>
                <tbody>
                  {period.records.map((row) => (
                    <tr key={row.id} className="border-t border-border">
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-navy">
                          {row.employeeName}
                        </p>
                        <p className="text-xs text-muted">
                          {row.employeeNumber}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 capitalize text-muted">
                        {row.paymentStatus}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-navy">
                        {formatMoney(row.netPay, period.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {period.payableRecordIds.length > period.records.length ? (
                <p className="border-t border-border px-4 py-2 text-xs text-muted">
                  Showing first {period.records.length} of{" "}
                  {period.payableRecordIds.length} payable records.
                </p>
              ) : null}
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    issued: "bg-[#e8eef8] text-navy",
    partially_paid: "bg-[#fff4e5] text-warning",
    overdue: "bg-[#fdecee] text-danger",
    paid: "bg-primary-soft text-primary",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
        styles[status] ?? "bg-surface text-muted"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}
