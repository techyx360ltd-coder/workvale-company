"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BillingPeriodsPanel } from "@/components/billing/billing-periods-panel";
import {
  ClientInvoiceDetail,
  type InvoiceDetailBundle,
} from "@/components/billing/client-invoice-detail";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  getClientInvoice,
  listClientInvoices,
  refreshClientBillingOverdue,
  type ApiClientInvoice,
  type ApiClientInvoiceStatus,
} from "@/lib/api";
import { displayName } from "@/lib/company-session";
import { toast } from "@/lib/toast";

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "pending_approval", label: "Pending approval" },
  { value: "approved", label: "Approved" },
  { value: "issued", label: "Issued" },
  { value: "partially_paid", label: "Partially paid" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
  { value: "void", label: "Void" },
];

type TabId = "periods" | "invoices";

function money(currency: string, value: number) {
  return `${currency} ${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ClientInvoicingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clientIdFilter = searchParams.get("clientId") || undefined;
  const { openSidebar } = useDashboardShell();
  const { session } = useCompanySession();
  const [tab, setTab] = useState<TabId>(
    clientIdFilter ? "invoices" : "periods",
  );
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ApiClientInvoice[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [openInvoice, setOpenInvoice] = useState<InvoiceDetailBundle | null>(
    null,
  );
  const [refreshingOverdue, setRefreshingOverdue] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listClientInvoices({
        status: status === "all" ? undefined : status,
        search: appliedSearch.trim() || undefined,
        clientId: clientIdFilter,
      });
      setItems(result.items);
      setStats(result.stats);
    } catch (error) {
      toast.error(
        "Unable to load invoices",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [status, appliedSearch, clientIdFilter]);

  useEffect(() => {
    if (tab === "invoices") void load();
  }, [tab, load]);

  const summary = useMemo(
    () => [
      { label: "Total", value: stats.total ?? items.length },
      { label: "Draft", value: stats.draft ?? 0 },
      { label: "Issued", value: stats.issued ?? 0 },
      { label: "Paid", value: stats.paid ?? 0 },
      { label: "Overdue", value: stats.overdue ?? 0 },
    ],
    [stats, items.length],
  );

  const outstandingTotal = useMemo(
    () =>
      items
        .filter(
          (row) =>
            row.status === "issued" ||
            row.status === "partially_paid" ||
            row.status === "overdue",
        )
        .reduce((sum, row) => sum + row.balanceDue, 0),
    [items],
  );

  async function openDetail(invoiceId: string) {
    setOpeningId(invoiceId);
    try {
      const detail = await getClientInvoice(invoiceId);
      const fallbackSignatory =
        !detail.signatory && session?.user
          ? {
              userId: session.user.id,
              name: displayName(session.user),
              email: session.user.email,
              jobTitle: session.user.jobTitle ?? null,
              signatureUrl: session.user.signatureUrl ?? null,
            }
          : detail.signatory;
      setOpenInvoice({
        ...detail,
        payments: detail.payments ?? [],
        approvalSteps: detail.approvalSteps ?? [],
        signatory: fallbackSignatory,
      });
      setTab("invoices");
    } catch (error) {
      toast.error(
        "Unable to open invoice",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setOpeningId(null);
    }
  }

  async function refreshOverdue() {
    setRefreshingOverdue(true);
    try {
      const result = await refreshClientBillingOverdue();
      toast.success(
        "Overdue refreshed",
        `${result.markedOverdue} marked · ${result.clearedOverdue} cleared`,
      );
      await load();
    } catch (error) {
      toast.error(
        "Unable to refresh overdue",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setRefreshingOverdue(false);
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Payroll & Finance / Client Invoicing"
        onOpenSidebar={openSidebar}
      />

      <div className="space-y-6 px-6 py-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-navy">Client Invoicing</h1>
            <p className="mt-1 text-sm text-muted">
              Billing periods, draft generation, approval, issue, payments, and
              print-ready invoices.
            </p>
            {clientIdFilter ? (
              <p className="mt-2 text-xs font-semibold text-primary">
                Filtered to one client ·{" "}
                <button
                  type="button"
                  onClick={() => router.push("/client-invoicing")}
                  className="underline"
                >
                  Clear filter
                </button>
              </p>
            ) : null}
          </div>
          {tab === "invoices" ? (
            <button
              type="button"
              disabled={refreshingOverdue}
              onClick={() => void refreshOverdue()}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              {refreshingOverdue ? "Refreshing…" : "Refresh overdue"}
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "periods", label: "Billing periods" },
              { id: "invoices", label: "Invoices" },
            ] as const
          ).map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === entry.id
                  ? "bg-primary text-white"
                  : "border border-border bg-white text-navy hover:bg-surface"
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {tab === "periods" ? (
          <BillingPeriodsPanel onOpenInvoice={(id) => void openDetail(id)} />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {summary.map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-border bg-white px-4 py-3 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
                >
                  <p className="text-xs tracking-wide text-muted uppercase">
                    {card.label}
                  </p>
                  <p className="mt-1 text-xl font-bold text-navy">{card.value}</p>
                </div>
              ))}
            </div>

            {items.length > 0 ? (
              <p className="text-sm text-muted">
                Open balance on this list:{" "}
                <span className="font-semibold text-navy">
                  {money(items[0]?.currency || "NGN", outstandingTotal)}
                </span>
              </p>
            ) : null}

            <div className="rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto]">
                <label className="block text-sm font-medium text-navy">
                  Search
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        setAppliedSearch(search);
                      }
                    }}
                    placeholder="Invoice number or client"
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                <CustomSelect
                  label="Status"
                  value={status}
                  onChange={setStatus}
                  options={STATUS_OPTIONS}
                />
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedSearch(search);
                      if (search.trim() === appliedSearch.trim()) {
                        void load();
                      }
                    }}
                    className="h-11 w-full rounded-xl border border-border px-4 text-sm font-semibold text-navy hover:bg-surface sm:w-auto"
                  >
                    Refresh
                  </button>
                </div>
              </div>
            </div>

            <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              {loading ? (
                <p className="px-5 py-10 text-sm text-muted">Loading invoices…</p>
              ) : items.length === 0 ? (
                <div className="px-5 py-10">
                  <p className="text-sm font-semibold text-navy">
                    No invoices yet
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Create a billing period and generate drafts, then manage
                    approval and issue here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-[900px] w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Invoice</th>
                        <th className="px-5 py-3 font-semibold">Client</th>
                        <th className="px-5 py-3 font-semibold">Period</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Total
                        </th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Balance
                        </th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((row) => (
                        <tr
                          key={row.id}
                          className="border-t border-border/80 hover:bg-surface/60"
                        >
                          <td className="px-5 py-3 font-semibold text-navy">
                            {row.invoiceNumber}
                          </td>
                          <td className="px-5 py-3 text-navy">
                            {row.clientName || "—"}
                          </td>
                          <td className="px-5 py-3 text-muted">
                            {row.periodStart} → {row.periodEnd}
                          </td>
                          <td className="px-5 py-3">
                            <StatusPill status={row.status} />
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-navy">
                            {money(row.currency, row.totalAmount)}
                          </td>
                          <td className="px-5 py-3 text-right text-navy">
                            {money(row.currency, row.balanceDue)}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              disabled={openingId === row.id}
                              onClick={() => void openDetail(row.id)}
                              className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                            >
                              {openingId === row.id ? "Opening…" : "Open"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {openInvoice ? (
        <ClientInvoiceDetail
          detail={openInvoice}
          onClose={() => setOpenInvoice(null)}
          onChanged={(next) => {
            setOpenInvoice(next);
            void load();
          }}
        />
      ) : null}
    </>
  );
}

function StatusPill({ status }: { status: ApiClientInvoiceStatus }) {
  const tone =
    status === "paid" || status === "approved"
      ? "bg-primary-soft text-primary"
      : status === "overdue" || status === "void"
        ? "bg-[#fff4e5] text-warning"
        : status === "issued" || status === "partially_paid"
          ? "bg-[#eef2ff] text-[#2857FF]"
          : status === "pending_approval"
            ? "bg-[#fff4e5] text-warning"
            : "bg-surface text-muted";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${tone}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
