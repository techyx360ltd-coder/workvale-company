"use client";

import { useCallback, useEffect, useState } from "react";
import { CustomSelect } from "@/components/ui/custom-select";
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
        onClick: async () => {
          if (!window.confirm(`Delete billing period “${row.name}”?`)) return;
          try {
            await deleteClientBillingPeriod(row.id);
            toast.success("Period deleted");
            if (selectedId === row.id) setSelectedId(null);
            await refresh();
          } catch (error) {
            toast.error(
              "Delete failed",
              error instanceof Error ? error.message : "Please try again.",
            );
          }
        },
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
          <p className="px-5 py-10 text-sm text-muted">
            No billing periods yet. Create one to generate client invoice
            drafts.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[920px] w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-medium">Period</th>
                  <th className="px-5 py-3 font-medium">Range</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Invoices</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-5 py-3.5">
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
                    </td>
                    <td className="px-5 py-3.5 text-muted">
                      {row.startDate} → {row.endDate}
                    </td>
                    <td className="px-5 py-3.5">
                      <PeriodStatusPill status={row.status} />
                    </td>
                    <td className="px-5 py-3.5 text-navy">
                      {row.invoiceCount}/{row.clientCount || "—"}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-navy">
                      {row.generatedAt
                        ? `${row.currency} ${row.totalAmount.toLocaleString()}`
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <RowActionsMenu
                        aria-label={`Actions for ${row.name}`}
                        items={actions(row)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-semibold text-primary hover:underline"
          >
            ← Back to periods
          </button>
          <h2 className="mt-2 text-xl font-bold text-navy">{period.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {period.startDate} → {period.endDate} ·{" "}
            <PeriodStatusPill status={period.status} />
          </p>
        </div>
        {canGenerate ? (
          <button
            type="button"
            disabled={generating}
            onClick={() => void generate()}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {generating
              ? "Generating…"
              : period.generatedAt
                ? "Regenerate drafts"
                : "Generate drafts"}
          </button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat label="Clients" value={period.clientCount} />
        <MiniStat label="Invoices" value={period.invoiceCount} />
        <MiniStat label="Warnings" value={period.warningCount} />
        <MiniStat
          label="Total"
          value={`${period.currency} ${period.totalAmount.toLocaleString()}`}
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        {invoices.length === 0 ? (
          <p className="px-5 py-10 text-sm text-muted">
            No invoices in this period yet. Generate drafts to create them.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[880px] w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Balance</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-5 py-3.5 font-semibold text-navy">
                      {row.invoiceNumber}
                      {(row.warnings?.length ?? 0) > 0 ? (
                        <p className="text-xs font-normal text-warning">
                          {row.warnings.length} warning
                          {row.warnings.length === 1 ? "" : "s"}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5 text-navy">
                      {row.clientName || "—"}
                    </td>
                    <td className="px-5 py-3.5 capitalize text-navy">
                      {row.status.replaceAll("_", " ")}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-navy">
                      {row.currency} {row.totalAmount.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-navy">
                      {row.currency} {row.balanceDue.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(row.id)}
                        className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-navy hover:bg-surface"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <form
        onSubmit={(event) => void onSubmit(event)}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
      >
        <h3 className="text-lg font-bold text-navy">New billing period</h3>
        <p className="mt-1 text-sm text-muted">
          Choose the date range to bill. Optionally limit to one client.
        </p>
        <div className="mt-4 space-y-3">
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
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Creating…" : "Create period"}
          </button>
        </div>
      </form>
    </div>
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

function PeriodStatusPill({ status }: { status: string }) {
  const tone =
    status === "ready" || status === "closed"
      ? "bg-primary-soft text-primary"
      : status === "invoicing"
        ? "bg-[#eef2ff] text-[#2857FF]"
        : "bg-surface text-muted";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${tone}`}
    >
      {status}
    </span>
  );
}

function fieldClass() {
  return "mt-1 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}
