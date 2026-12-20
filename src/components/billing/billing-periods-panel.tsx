"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import {
  createClientBillingPeriod,
  deleteClientBillingPeriod,
  generateClientBillingPeriod,
  listClientBillingPeriodInvoices,
  listClientBillingPeriods,
  listClients,
  type ApiClient,
  type ApiClientBillingPeriod,
  type ApiClientInvoice,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";

export function BillingPeriodsPanel({
  onOpenInvoice,
}: {
  onOpenInvoice: (invoiceId: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ApiClientBillingPeriod[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    ready: 0,
    invoicing: 0,
    closed: 0,
  });
  const [compose, setCompose] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<ApiClientBillingPeriod | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = useCallback(async () => {
    const data = await listClientBillingPeriods();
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
            "Unable to load billing periods",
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

  function actions(row: ApiClientBillingPeriod): RowActionItem[] {
    const menu: RowActionItem[] = [
      { label: "Open", onClick: () => setSelectedId(row.id) },
    ];
    if (row.status === "draft" || row.status === "ready") {
      menu.push({
        label: row.generatedAt ? "Regenerate drafts" : "Generate drafts",
        onClick: async () => {
          try {
            const result = await generateClientBillingPeriod(row.id);
            toast.success(
              "Drafts generated",
              `${result.invoices.length} invoice${result.invoices.length === 1 ? "" : "s"}`,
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
      menu.push({
        label: "Delete",
        tone: "danger",
        onClick: () => setDeleteTarget(row),
      });
    }
    return menu;
  }

  if (selectedId) {
    return (
      <PeriodDetail
        periodId={selectedId}
        onBack={() => setSelectedId(null)}
        onChanged={refresh}
        onOpenInvoice={onOpenInvoice}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat label="Periods" value={stats.total} />
        <MiniStat label="Draft" value={stats.draft} />
        <MiniStat label="Ready" value={stats.ready} tone="success" />
        <MiniStat label="Invoicing" value={stats.invoicing} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Create a billing period, then generate draft client invoices from
          deployments and contract fees.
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
            variant="billing"
            title="No billing periods yet"
            description="Create a period to generate client invoice drafts from deployments and contracts."
            actionLabel="+ New period"
            onAction={() => setCompose(true)}
          />
        ) : (
          <DataTable
            caption="Billing periods"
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
                id: "status",
                header: "Status",
                cell: (row) => <PeriodStatusPill status={row.status} />,
              },
              {
                id: "invoices",
                header: "Invoices",
                className: "text-navy",
                cell: (row) => (
                  <>
                    {row.invoiceCount}/{row.clientCount || "—"}
                  </>
                ),
              },
              {
                id: "total",
                header: "Total",
                className: "font-semibold text-navy",
                cell: (row) =>
                  row.generatedAt
                    ? formatMoney(row.totalAmount, row.currency)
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
        <CreateBillingPeriodModal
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
          title={`Delete billing period “${deleteTarget.name}”?`}
          description="This permanently removes the billing period and its draft data."
          confirmLabel="Delete"
          busyLabel="Deleting…"
          tone="danger"
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            void (async () => {
              setDeleting(true);
              try {
                await deleteClientBillingPeriod(deleteTarget.id);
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
  onOpenInvoice,
}: {
  periodId: string;
  onBack: () => void;
  onChanged: () => Promise<void>;
  onOpenInvoice: (invoiceId: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [period, setPeriod] = useState<ApiClientBillingPeriod | null>(null);
  const [invoices, setInvoices] = useState<ApiClientInvoice[]>([]);

  const load = useCallback(async () => {
    const [periods, invoiceData] = await Promise.all([
      listClientBillingPeriods(),
      listClientBillingPeriodInvoices(periodId),
    ]);
    setPeriod(periods.items.find((row) => row.id === periodId) ?? null);
    setInvoices(invoiceData.items);
  }, [periodId]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        await load();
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
    void run();
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function generate() {
    setGenerating(true);
    try {
      const result = await generateClientBillingPeriod(periodId);
      toast.success(
        "Drafts generated",
        `${result.invoices.length} invoice${result.invoices.length === 1 ? "" : "s"}`,
      );
      await load();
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

  if (loading || !period) {
    return <p className="text-sm text-muted">Loading period…</p>;
  }

  const canGenerate = period.status === "draft" || period.status === "ready";

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-navy"
      >
        <span aria-hidden>←</span>
        Back to periods
      </button>

      <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-navy sm:text-2xl">
                {period.name}
              </h2>
              <PeriodStatusPill status={period.status} />
            </div>
            <p className="mt-1.5 text-sm text-muted">
              {formatPeriodRange(period.startDate, period.endDate)}
              {period.currency ? ` · ${period.currency}` : ""}
            </p>
            <p className="mt-2 text-sm text-muted">
              Generate client invoice drafts for this billing period, then open
              each invoice to review and issue.
            </p>
          </div>
          {canGenerate ? (
            <button
              type="button"
              disabled={generating}
              onClick={() => void generate()}
              className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {generating
                ? "Generating…"
                : period.generatedAt
                  ? "Regenerate drafts"
                  : "Generate drafts"}
            </button>
          ) : null}
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat label="Clients" value={period.clientCount} />
        <MiniStat label="Invoices" value={period.invoiceCount} />
        <MiniStat label="Warnings" value={period.warningCount} />
        <MiniStat
          label="Total"
          value={formatMoney(period.totalAmount, period.currency)}
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        {invoices.length === 0 ? (
          <EmptyState
            variant="invoice"
            title="No invoices in this period yet"
            description="Generate drafts to create client invoices from deployments and contract fees."
          />
        ) : (
          <DataTable
            caption="Invoices in this billing period"
            rows={invoices}
            rowKey={(row) => row.id}
            tableClassName="min-w-[880px] whitespace-nowrap"
            columns={[
              {
                id: "invoice",
                header: "Invoice",
                className: "font-semibold text-navy",
                cell: (row) => (
                  <>
                    {row.invoiceNumber}
                    {(row.warnings?.length ?? 0) > 0 ? (
                      <p className="text-xs font-normal text-warning">
                        {row.warnings.length} warning
                        {row.warnings.length === 1 ? "" : "s"}
                      </p>
                    ) : null}
                  </>
                ),
              },
              {
                id: "client",
                header: "Client",
                className: "text-navy",
                cell: (row) => row.clientName || "—",
              },
              {
                id: "status",
                header: "Status",
                className: "capitalize text-navy",
                cell: (row) => row.status.replaceAll("_", " "),
              },
              {
                id: "total",
                header: "Total",
                className: "font-semibold text-navy",
                cell: (row) => formatMoney(row.totalAmount, row.currency),
              },
              {
                id: "balance",
                header: "Balance",
                className: "text-navy",
                cell: (row) => formatMoney(row.balanceDue, row.currency),
              },
              {
                id: "actions",
                header: "Actions",
                cell: (row) => (
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(row.id)}
                    className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-navy hover:bg-surface"
                  >
                    Open
                  </button>
                ),
              },
            ]}
          />
        )}
      </section>
    </div>
  );
}

function CreateBillingPeriodModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (period: ApiClientBillingPeriod) => Promise<void>;
}) {
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const monthEndDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const monthEnd = `${monthEndDate.getFullYear()}-${String(monthEndDate.getMonth() + 1).padStart(2, "0")}-${String(monthEndDate.getDate()).padStart(2, "0")}`;
  const defaultName = `${now.toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
  })} client billing`;

  const formId = useId();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(defaultName);
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(monthEnd);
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
      const period = await createClientBillingPeriod({
        name: name.trim(),
        startDate,
        endDate,
        clientId: clientId === "all" ? null : clientId,
        notes: notes.trim() || undefined,
      });
      toast.success("Billing period created");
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
      title="New billing period"
      description="Choose the date range to bill. Optionally limit to one client."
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
          label="Client filter"
          value={clientId}
          onChange={setClientId}
          options={[
            { value: "all", label: "All eligible clients" },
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
            className={fieldClass()}
          />
        </label>
      </form>
    </Modal>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "success";
}) {
  return (
    <div className="rounded-2xl border border-border bg-white px-4 py-3 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p
        className={`mt-1 text-xl font-bold ${tone === "success" ? "text-primary" : "text-navy"}`}
      >
        {value}
      </p>
    </div>
  );
}

function formatPeriodRange(startDate: string, endDate: string) {
  return `${formatPeriodDate(startDate)} – ${formatPeriodDate(endDate)}`;
}

function formatPeriodDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function PeriodStatusPill({ status }: { status: string }) {
  const tone =
    status === "ready" || status === "closed"
      ? "bg-primary-soft text-primary"
      : status === "invoicing"
        ? "bg-[#eef2ff] text-[#2857FF]"
        : status === "draft"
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

function fieldClass() {
  return "mt-1 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}
