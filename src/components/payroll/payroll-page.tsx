"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { PayrollPeriodsPanel } from "@/components/payroll/payroll-periods-panel";
import { SalaryStructuresPanel } from "@/components/payroll/salary-structures-panel";
import {
  createPayComponent,
  deletePayComponent,
  getPayrollOverview,
  updatePayComponent,
  type ApiPayComponent,
  type ApiPayComponentCalculation,
  type ApiPayComponentKind,
  type ApiPayrollPolicy,
} from "@/lib/api";
import {
  formatAmount,
  formatAmountInput,
  toApiAmountNumber,
} from "@/lib/money";
import { toast } from "@/lib/toast";

type PayrollTab = "periods" | "overview" | "structures" | "components";

export function PayrollPage() {
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<PayrollTab>("periods");
  const [loading, setLoading] = useState(true);
  const [policy, setPolicy] = useState<ApiPayrollPolicy | null>(null);
  const [components, setComponents] = useState<ApiPayComponent[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    earnings: 0,
    deductions: 0,
  });
  const [structureStats, setStructureStats] = useState({
    totalEmployees: 0,
    ready: 0,
    missing: 0,
    withOverrides: 0,
  });
  const [periodStats, setPeriodStats] = useState({
    total: 0,
    draft: 0,
    review: 0,
    locked: 0,
  });
  const [compose, setCompose] = useState(false);
  const [editing, setEditing] = useState<ApiPayComponent | null>(null);

  const refresh = useCallback(async () => {
    const data = await getPayrollOverview();
    setPolicy(data.policy);
    setComponents(data.components.items);
    setStats(data.components.stats);
    setStructureStats(data.structures.stats);
    setPeriodStats(data.periods.stats);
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
            "Unable to load payroll",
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

  async function toggleActive(row: ApiPayComponent) {
    try {
      const updated = await updatePayComponent(row.id, {
        isActive: !row.isActive,
      });
      setComponents((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        updated.isActive ? "Component activated" : "Component deactivated",
        updated.name,
      );
      await refresh();
    } catch (error) {
      toast.error(
        "Unable to update component",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function remove(row: ApiPayComponent) {
    if (!window.confirm(`Delete “${row.name}”?`)) return;
    try {
      await deletePayComponent(row.id);
      toast.success("Component deleted", row.name);
      await refresh();
    } catch (error) {
      toast.error(
        "Unable to delete",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function actions(row: ApiPayComponent): RowActionItem[] {
    const items: RowActionItem[] = [
      { label: "Edit", onClick: () => setEditing(row) },
      {
        label: row.isActive ? "Deactivate" : "Activate",
        tone: "warning",
        separatorBefore: true,
        onClick: () => void toggleActive(row),
      },
    ];
    if (!row.isSystem) {
      items.push({
        label: "Delete",
        tone: "danger",
        onClick: () => void remove(row),
      });
    }
    return items;
  }

  const policySummary = useMemo(() => {
    if (!policy) return [];
    return [
      { label: "Frequency", value: policy.frequency },
      { label: "Population", value: policy.defaultPopulation },
      { label: "Pay type", value: policy.defaultPayType },
      { label: "Currency", value: policy.currency },
      {
        label: "Cut-off / pay day",
        value: `${policy.cutOffDay} / ${policy.paymentDay}`,
      },
      { label: "Attendance gate", value: policy.attendanceGate },
      { label: "Approval", value: policy.approvalMode.replaceAll("_", " ") },
      { label: "Overtime", value: policy.overtimeMode.replaceAll("_", " ") },
    ];
  }, [policy]);

  return (
    <>
      <Topbar
        breadcrumb="Payroll & Finance / Payroll"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Payroll
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Manage salary structures, pay components, and payroll periods for
              your workforce.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href="/company-settings?section=payroll-settings"
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Payroll policy
            </Link>
            {tab === "components" ? (
              <button
                type="button"
                onClick={() => setCompose(true)}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                + Add component
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "periods", label: "Periods" },
              { id: "structures", label: "Salary structures" },
              { id: "components", label: "Pay components" },
              { id: "overview", label: "Policy overview" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold ${
                tab === item.id
                  ? "bg-navy text-white"
                  : "bg-white text-muted ring-1 ring-border hover:text-navy"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "periods" ? <PayrollPeriodsPanel /> : null}
        {tab === "structures" ? <SalaryStructuresPanel /> : null}

        {tab === "overview" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat
                label="Periods"
                value={periodStats.total}
                hint={`${periodStats.review} in review`}
              />
              <Stat
                label="Payroll ready"
                value={structureStats.ready}
                hint={`${structureStats.missing} still missing`}
                tone="success"
              />
              <Stat
                label="Components"
                value={stats.active}
                hint={`${stats.total} in catalog`}
              />
              <Stat
                label="Deductions"
                value={stats.deductions}
                hint="Active deductions"
              />
            </div>
            <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold text-navy">
                  Company policy
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Defaults for payroll runs. Edit in Settings when this
                  company&apos;s rules change.
                </p>
              </div>
              {loading || !policy ? (
                <p className="px-5 py-8 text-sm text-muted">Loading…</p>
              ) : (
                <div className="grid gap-3 px-5 py-5 sm:grid-cols-2 lg:grid-cols-4">
                  {policySummary.map((row) => (
                    <div key={row.label}>
                      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                        {row.label}
                      </p>
                      <p className="mt-1 text-sm font-semibold capitalize text-navy">
                        {row.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}

        {tab === "components" ? (
          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-navy">
                Pay components
              </h2>
              <p className="mt-1 text-sm text-muted">
                Allowances and deductions this company can attach to salary
                structures. System items can be deactivated but not deleted.
              </p>
            </div>
            {loading ? (
              <p className="px-5 py-8 text-sm text-muted">Loading…</p>
            ) : components.length === 0 ? (
              <EmptyState
                variant="payroll"
                title="No pay components yet"
                description="Add allowances and deductions this company can attach to salary structures."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-[860px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Component</th>
                      <th className="px-5 py-3 font-medium">Kind</th>
                      <th className="px-5 py-3 font-medium">Calculation</th>
                      <th className="px-5 py-3 font-medium">Default</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {components.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-navy">{row.name}</p>
                          <p className="text-xs text-muted">
                            {row.code}
                            {row.isSystem ? " · system" : ""}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 capitalize text-navy">
                          {row.kind}
                        </td>
                        <td className="px-5 py-3.5 text-muted">
                          {calculationLabel(row.calculation)}
                        </td>
                        <td className="px-5 py-3.5 text-navy">
                          {row.calculation === "percentage_of_basic"
                            ? `${row.percentage ?? 0}%`
                            : row.defaultAmount != null
                              ? formatAmount(row.defaultAmount)
                              : "On employee"}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              row.isActive
                                ? "bg-primary-soft text-primary"
                                : "bg-surface text-muted"
                            }`}
                          >
                            {row.isActive ? "Active" : "Inactive"}
                          </span>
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
        ) : null}
      </div>

      {compose ? (
        <ComponentModal
          title="Add pay component"
          onClose={() => setCompose(false)}
          onSave={async (payload) => {
            await createPayComponent(payload);
            setCompose(false);
            toast.success("Component created", payload.name);
            await refresh();
          }}
        />
      ) : null}
      {editing ? (
        <ComponentModal
          title="Edit pay component"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={async (payload) => {
            await updatePayComponent(editing.id, {
              name: payload.name,
              kind: payload.kind,
              calculation: payload.calculation,
              defaultAmount: payload.defaultAmount,
              percentage: payload.percentage,
              isActive: payload.isActive,
              sortOrder: payload.sortOrder,
              description: payload.description,
            });
            setEditing(null);
            toast.success("Component updated", payload.name);
            await refresh();
          }}
        />
      ) : null}
    </>
  );
}

function calculationLabel(value: ApiPayComponentCalculation) {
  if (value === "fixed") return "Fixed default";
  if (value === "percentage_of_basic") return "% of basic";
  return "Set on employee";
}

function Stat({
  label,
  value,
  hint,
  tone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  tone?: "muted" | "success";
}) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p
        className={`mt-2 text-xs font-medium ${
          tone === "success" ? "text-primary" : "text-muted"
        }`}
      >
        {hint}
      </p>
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
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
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

function fieldClass() {
  return "mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}

function ComponentModal({
  title,
  initial,
  onClose,
  onSave,
}: {
  title: string;
  initial?: ApiPayComponent;
  onClose: () => void;
  onSave: (payload: {
    code: string;
    name: string;
    kind: ApiPayComponentKind;
    calculation: ApiPayComponentCalculation;
    defaultAmount?: number | null;
    percentage?: number | null;
    isActive?: boolean;
    sortOrder?: number;
    description?: string;
  }) => Promise<void>;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [kind, setKind] = useState<ApiPayComponentKind>(
    initial?.kind ?? "earning",
  );
  const [calculation, setCalculation] = useState<ApiPayComponentCalculation>(
    initial?.calculation ?? "employee_amount",
  );
  const [defaultAmount, setDefaultAmount] = useState(
    initial?.defaultAmount != null
      ? formatAmountInput(String(initial.defaultAmount))
      : "",
  );
  const [percentage, setPercentage] = useState(
    initial?.percentage != null ? String(initial.percentage) : "",
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const lockCode = Boolean(initial);

  async function submit() {
    if (!name.trim() || (!lockCode && !code.trim())) {
      toast.error("Missing fields", "Name and code are required.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        code: code.trim(),
        name: name.trim(),
        kind,
        calculation,
        defaultAmount:
          calculation === "fixed"
            ? toApiAmountNumber(defaultAmount) || 0
            : defaultAmount
              ? toApiAmountNumber(defaultAmount)
              : null,
        percentage:
          calculation === "percentage_of_basic"
            ? Number(percentage) || 0
            : percentage
              ? Number(percentage)
              : null,
        isActive,
        description: description.trim() || undefined,
      });
    } catch (error) {
      toast.error(
        "Unable to save component",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title={title}
      subtitle="These components become available on employee salary structures."
      onClose={onClose}
    >
      <div className="space-y-3">
        {!lockCode ? (
          <label className="block text-sm font-medium text-navy">
            Code
            <input
              className={fieldClass()}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="e.g. night_allowance"
            />
          </label>
        ) : null}
        <label className="block text-sm font-medium text-navy">
          Name
          <input
            className={fieldClass()}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <CustomSelect
            label="Kind"
            value={kind}
            onChange={(value) => setKind(value as ApiPayComponentKind)}
            options={[
              { value: "earning", label: "Earning" },
              { value: "deduction", label: "Deduction" },
            ]}
          />
          <CustomSelect
            label="Calculation"
            value={calculation}
            onChange={(value) =>
              setCalculation(value as ApiPayComponentCalculation)
            }
            options={[
              { value: "employee_amount", label: "Set on employee" },
              { value: "fixed", label: "Fixed default" },
              { value: "percentage_of_basic", label: "% of basic" },
            ]}
          />
        </div>
        {calculation === "fixed" ? (
          <label className="block text-sm font-medium text-navy">
            Default amount
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              className={fieldClass()}
              value={defaultAmount}
              placeholder="0.00"
              onChange={(event) =>
                setDefaultAmount(formatAmountInput(event.target.value))
              }
              onBlur={() => {
                const normalized = toApiAmountNumber(defaultAmount);
                if (normalized == null) return;
                setDefaultAmount(formatAmountInput(normalized.toFixed(2)));
              }}
            />
          </label>
        ) : null}
        {calculation === "percentage_of_basic" ? (
          <label className="block text-sm font-medium text-navy">
            Percentage of basic
            <input
              type="number"
              className={fieldClass()}
              value={percentage}
              onChange={(event) => setPercentage(event.target.value)}
            />
          </label>
        ) : null}
        <label className="block text-sm font-medium text-navy">
          Description
          <input
            className={fieldClass()}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-navy">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            className="h-4 w-4 rounded border-border text-primary"
          />
          Active
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save component"}
        </button>
      </div>
    </ModalShell>
  );
}
