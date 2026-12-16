"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import {
  deleteDeploymentSalaryStructure,
  deleteEmployeeSalaryStructure,
  getEmployeeSalaryStructure,
  listSalaryStructures,
  upsertDeploymentSalaryStructure,
  upsertEmployeeSalaryStructure,
  type ApiSalaryPayType,
  type ApiSalaryStructureListItem,
} from "@/lib/api";
import {
  formatAmountInput,
  formatMoney,
  parseAmount,
  toApiAmountNumber,
} from "@/lib/money";
import { toast } from "@/lib/toast";

type ReadyFilter = "all" | "ready" | "missing";

export function SalaryStructuresPanel() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ApiSalaryStructureListItem[]>([]);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    ready: 0,
    missing: 0,
    withOverrides: 0,
  });
  const [search, setSearch] = useState("");
  const [ready, setReady] = useState<ReadyFilter>("all");
  const [category, setCategory] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const data = await listSalaryStructures({
      search: search.trim() || undefined,
      ready,
      category: category === "all" ? undefined : category,
    });
    setItems(data.items);
    setStats(data.stats);
  }, [search, ready, category]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load structures",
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

  function actions(row: ApiSalaryStructureListItem): RowActionItem[] {
    return [
      {
        label: row.payrollReady ? "Edit structure" : "Set structure",
        onClick: () => setEditingId(row.employeeId),
      },
    ];
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat label="Active employees" value={stats.totalEmployees} />
        <MiniStat label="Payroll ready" value={stats.ready} tone="success" />
        <MiniStat label="Missing structure" value={stats.missing} tone="warning" />
        <MiniStat label="Deployment overrides" value={stats.withOverrides} />
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-5">
        <label className="relative block">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search employee name or number"
            className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <CustomSelect
            label="Readiness"
            value={ready}
            onChange={(value) => setReady(value as ReadyFilter)}
            options={[
              { value: "all", label: "All employees" },
              { value: "ready", label: "Payroll ready" },
              { value: "missing", label: "Missing structure" },
            ]}
          />
          <CustomSelect
            label="Category"
            value={category}
            onChange={setCategory}
            options={[
              { value: "all", label: "All categories" },
              { value: "internal", label: "Internal" },
              { value: "outsourced", label: "Outsourced" },
            ]}
          />
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        {loading ? (
          <p className="px-5 py-10 text-sm text-muted">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyState
            variant="search"
            title="No employees match these filters"
            description="Try adjusting search, readiness, or category filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[900px] w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Pay type</th>
                  <th className="px-5 py-3 font-medium">Basic</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.employeeId} className="border-t border-border">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy">{row.employeeName}</p>
                      <p className="text-xs text-muted">
                        {row.employeeNumber}
                        {row.jobTitle ? ` · ${row.jobTitle}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 capitalize text-navy">
                      {row.category}
                    </td>
                    <td className="px-5 py-3.5 capitalize text-muted">
                      {row.payType ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-navy">
                      {row.basicAmount != null
                        ? formatMoney(row.basicAmount, row.currency ?? "NGN")
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          row.payrollReady
                            ? "bg-primary-soft text-primary"
                            : "bg-[#fff4e5] text-warning"
                        }`}
                      >
                        {row.readinessLabel}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <RowActionsMenu
                        aria-label={`Actions for ${row.employeeName}`}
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

      {editingId ? (
        <StructureEditorModal
          employeeId={editingId}
          onClose={() => setEditingId(null)}
          onSaved={async () => {
            setEditingId(null);
            await refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone = "muted",
}: {
  label: string;
  value: number;
  tone?: "muted" | "success" | "warning";
}) {
  const toneClass =
    tone === "success"
      ? "text-primary"
      : tone === "warning"
        ? "text-warning"
        : "text-muted";
  return (
    <article className="rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold tracking-tight text-navy`}>
        {value.toLocaleString()}
      </p>
      <p className={`mt-1 text-xs font-medium ${toneClass}`}>Active workforce</p>
    </article>
  );
}

function fieldClass() {
  return "mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}

function StructureEditorModal({
  employeeId,
  onClose,
  onSaved,
}: {
  employeeId: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [payType, setPayType] = useState<ApiSalaryPayType>("monthly");
  const [currency, setCurrency] = useState("NGN");
  const [basicAmount, setBasicAmount] = useState("0");
  const [notes, setNotes] = useState("");
  const [lineAmounts, setLineAmounts] = useState<Record<string, string>>({});
  const [components, setComponents] = useState<
    Array<{
      id: string;
      code: string;
      name: string;
      kind: string;
      calculation: string;
      defaultAmount: number | null;
    }>
  >([]);
  const [deployments, setDeployments] = useState<
    Array<{
      id: string;
      clientName: string | null;
      jobTitle: string | null;
      override: { basicAmount: number; payType: ApiSalaryPayType } | null;
      salaryAmount: number | null;
    }>
  >([]);
  const [scope, setScope] = useState<"employee" | string>("employee");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await getEmployeeSalaryStructure(employeeId);
        if (cancelled) return;
        setName(data.employee.name);
        const structure = data.structure;
        setPayType(structure?.payType ?? data.suggested.payType);
        setCurrency(structure?.currency ?? data.suggested.currency);
        setBasicAmount(
          formatAmountInput(String(structure?.basicAmount ?? 0)),
        );
        setNotes(structure?.notes ?? "");
        const amounts: Record<string, string> = {};
        for (const component of data.suggested.components) {
          if (component.code === "basic") continue;
          const existing = structure?.lines.find(
            (line) => line.componentId === component.id,
          );
          amounts[component.id] = formatAmountInput(
            String(
              existing?.amount ??
                (component.calculation === "fixed"
                  ? component.defaultAmount ?? 0
                  : 0),
            ),
          );
        }
        setLineAmounts(amounts);
        setComponents(
          data.suggested.components.filter((row) => row.code !== "basic"),
        );
        setDeployments(
          data.deployments.map((row) => ({
            id: row.id,
            clientName: row.clientName,
            jobTitle: row.jobTitle,
            salaryAmount: row.salaryAmount,
            override: row.override
              ? {
                  basicAmount: row.override.basicAmount,
                  payType: row.override.payType,
                }
              : null,
          })),
        );
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to open structure",
            error instanceof Error ? error.message : "Please try again.",
          );
          onClose();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [employeeId, onClose]);

  const estimated = useMemo(() => {
    const basic = parseAmount(basicAmount) || 0;
    let earnings = 0;
    let deductions = 0;
    for (const component of components) {
      const amount = parseAmount(lineAmounts[component.id]) || 0;
      if (component.kind === "earning") earnings += amount;
      else deductions += amount;
    }
    return {
      basic,
      earnings,
      deductions,
      net: basic + earnings - deductions,
    };
  }, [basicAmount, components, lineAmounts]);

  async function save() {
    const basic = toApiAmountNumber(basicAmount);
    if (basic == null || basic < 0) {
      toast.error("Invalid basic", "Enter a valid basic amount.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        payType,
        currency,
        basicAmount: basic,
        notes: notes.trim() || undefined,
        lines: components.map((component) => ({
          componentId: component.id,
          amount: toApiAmountNumber(lineAmounts[component.id]) || 0,
        })),
        isActive: true,
      };
      if (scope === "employee") {
        await upsertEmployeeSalaryStructure(employeeId, payload);
      } else {
        await upsertDeploymentSalaryStructure(scope, payload);
      }
      toast.success(
        "Salary structure saved",
        scope === "employee" ? name : "Deployment override updated",
      );
      await onSaved();
    } catch (error) {
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function clearStructure() {
    if (!window.confirm("Remove this salary structure?")) return;
    setSaving(true);
    try {
      if (scope === "employee") {
        await deleteEmployeeSalaryStructure(employeeId);
      } else {
        await deleteDeploymentSalaryStructure(scope);
      }
      toast.success("Structure cleared");
      await onSaved();
    } catch (error) {
      toast.error(
        "Unable to clear",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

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
            <h3 className="text-lg font-semibold text-navy">Salary structure</h3>
            <p className="mt-1 text-sm text-muted">{name || "Employee"}</p>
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
          {loading ? (
            <p className="text-sm text-muted">Loading…</p>
          ) : (
            <div className="space-y-4">
              {deployments.length > 0 ? (
                <CustomSelect
                  label="Apply to"
                  value={scope}
                  onChange={setScope}
                  options={[
                    { value: "employee", label: "Employee default" },
                    ...deployments.map((row) => ({
                      value: row.id,
                      label: `Deployment · ${row.clientName ?? "Client"}${
                        row.override ? " (has override)" : ""
                      }`,
                    })),
                  ]}
                />
              ) : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <CustomSelect
                  label="Pay type"
                  value={payType}
                  onChange={(value) => setPayType(value as ApiSalaryPayType)}
                  options={[
                    { value: "monthly", label: "Monthly" },
                    { value: "daily", label: "Daily" },
                    { value: "hourly", label: "Hourly" },
                    { value: "contract", label: "Contract" },
                  ]}
                />
                <label className="block text-sm font-medium text-navy">
                  Currency
                  <input
                    className={fieldClass()}
                    value={currency}
                    onChange={(event) =>
                      setCurrency(event.target.value.toUpperCase())
                    }
                  />
                </label>
              </div>
              <label className="block text-sm font-medium text-navy">
                Basic amount
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  className={fieldClass()}
                  value={basicAmount}
                  placeholder="0.00"
                  onChange={(event) =>
                    setBasicAmount(formatAmountInput(event.target.value))
                  }
                  onBlur={() => {
                    const normalized = toApiAmountNumber(basicAmount);
                    if (normalized == null) return;
                    setBasicAmount(formatAmountInput(normalized.toFixed(2)));
                  }}
                />
              </label>
              <div className="space-y-2">
                <p className="text-sm font-semibold text-navy">Components</p>
                {components.map((component) => (
                  <label
                    key={component.id}
                    className="grid grid-cols-[1fr_140px] items-center gap-3 rounded-xl border border-border bg-surface/40 px-3 py-2"
                  >
                    <span className="text-sm text-navy">
                      {component.name}
                      <span className="ml-2 text-xs capitalize text-muted">
                        {component.kind}
                      </span>
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      className="h-10 rounded-lg border border-border bg-white px-2 text-right text-sm text-navy outline-none focus:border-primary"
                      value={lineAmounts[component.id] ?? "0"}
                      placeholder="0.00"
                      onChange={(event) =>
                        setLineAmounts((prev) => ({
                          ...prev,
                          [component.id]: formatAmountInput(event.target.value),
                        }))
                      }
                      onBlur={() => {
                        const raw = lineAmounts[component.id] ?? "0";
                        const normalized = toApiAmountNumber(raw);
                        if (normalized == null) return;
                        setLineAmounts((prev) => ({
                          ...prev,
                          [component.id]: formatAmountInput(
                            normalized.toFixed(2),
                          ),
                        }));
                      }}
                    />
                  </label>
                ))}
              </div>
              <label className="block text-sm font-medium text-navy">
                Notes
                <input
                  className={fieldClass()}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
              <div className="rounded-xl border border-border bg-surface/50 px-4 py-3 text-sm text-navy">
                Estimated net (before attendance rules):{" "}
                <span className="font-semibold">
                  {formatMoney(estimated.net, currency)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void save()}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save structure"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void clearStructure()}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
