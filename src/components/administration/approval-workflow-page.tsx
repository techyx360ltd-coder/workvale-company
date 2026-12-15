"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FieldInput, FieldSelect, FieldTextarea } from "@/components/clients/form-fields";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createApprovalWorkflow,
  deleteApprovalWorkflow,
  listApprovalWorkflows,
  patchApprovalWorkflow,
} from "@/lib/api";
import {
  approvalStageRoleOptions,
  mapApiApprovalWorkflow,
  toApiWorkflowModule,
  toApiWorkflowStatus,
  workflowModuleOptions,
  workflowStatusOptions,
  type ApprovalStageRole,
  type ApprovalWorkflowRecord,
  type WorkflowModule,
  type WorkflowStatus,
} from "@/lib/demo-approval-workflows";
import { toast } from "@/lib/toast";

function StatusPill({ status }: { status: WorkflowStatus }) {
  const styles: Record<WorkflowStatus, string> = {
    Active: "bg-primary-soft text-primary",
    Draft: "bg-[#fff4e5] text-warning",
    Inactive: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function ModulePill({ module }: { module: WorkflowModule }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-[#e8eef8] px-2.5 py-1 text-xs font-semibold text-navy">
      {module}
    </span>
  );
}

type CreateForm = {
  name: string;
  module: WorkflowModule;
  description: string;
  appliesTo: string;
  stages: ApprovalStageRole[];
};

const emptyCreateForm = (): CreateForm => ({
  name: "",
  module: "Employee Requests",
  description: "",
  appliesTo: "",
  stages: ["Requester", "Company HR"],
});

export function ApprovalWorkflowPage() {
  const { openSidebar } = useDashboardShell();
  const [workflows, setWorkflows] = useState<ApprovalWorkflowRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<ApprovalWorkflowRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(emptyCreateForm);
  const [creating, setCreating] = useState(false);

  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState<WorkflowModule | "all">("all");
  const [statusFilter, setStatusFilter] = useState<WorkflowStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const loadWorkflows = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listApprovalWorkflows();
      const mapped = response.items.map(mapApiApprovalWorkflow);
      setWorkflows(mapped);
      setSelectedId((prev) =>
        mapped.some((row) => row.id === prev) ? prev : (mapped[0]?.id ?? ""),
      );
    } catch (error) {
      toast.error(
        "Unable to load workflows",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkflows();
  }, [loadWorkflows]);

  useEffect(() => {
    const selected = workflows.find((row) => row.id === selectedId) ?? null;
    setDraft(selected ? { ...selected, stages: [...selected.stages] } : null);
  }, [workflows, selectedId]);

  const stats = useMemo(() => {
    const active = workflows.filter((row) => row.status === "Active").length;
    const draftCount = workflows.filter((row) => row.status === "Draft").length;
    const modules = new Set(workflows.map((row) => row.module)).size;
    return {
      total: workflows.length,
      active,
      draft: draftCount,
      modules,
    };
  }, [workflows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workflows.filter((row) => {
      if (moduleFilter !== "all" && row.module !== moduleFilter) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.module.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q) ||
        row.appliesTo.toLowerCase().includes(q)
      );
    });
  }, [workflows, search, moduleFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    moduleFilter !== "all" ||
    statusFilter !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, moduleFilter, statusFilter, pageSize]);

  function clearFilters() {
    setSearch("");
    setModuleFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  function updateDraft(
    updater: (row: ApprovalWorkflowRecord) => ApprovalWorkflowRecord,
  ) {
    setDraft((prev) => (prev ? updater(prev) : prev));
  }

  async function handleCreateWorkflow() {
    if (!createForm.name.trim()) {
      toast.error("Name required", "Enter a workflow name.");
      return;
    }
    if (createForm.stages.length === 0) {
      toast.error("Stages required", "Add at least one approval stage.");
      return;
    }
    setCreating(true);
    try {
      const saved = await createApprovalWorkflow({
        name: createForm.name.trim(),
        module: toApiWorkflowModule(createForm.module) as
          | "leave"
          | "attendance"
          | "payroll"
          | "employee_requests"
          | "expenses"
          | "recruitment"
          | "client_billing",
        description:
          createForm.description.trim() ||
          "Draft workflow — edit stages before activating.",
        appliesTo: createForm.appliesTo.trim() || createForm.module,
        stages: createForm.stages,
      });
      const mapped = mapApiApprovalWorkflow(saved);
      setWorkflows((prev) => [mapped, ...prev]);
      setSelectedId(mapped.id);
      setCreateOpen(false);
      setCreateForm(emptyCreateForm());
      toast.success("Workflow created", "Edit stages, then set status to Active.");
    } catch (error) {
      toast.error(
        "Could not create workflow",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function persistWorkflow(
    row: ApprovalWorkflowRecord,
    successTitle = "Workflow saved",
  ) {
    setSaving(true);
    try {
      const saved = await patchApprovalWorkflow(row.id, {
        name: row.name,
        description: row.description,
        appliesTo: row.appliesTo,
        stages: row.stages,
        module: toApiWorkflowModule(row.module) as
          | "leave"
          | "attendance"
          | "payroll"
          | "employee_requests"
          | "expenses"
          | "recruitment"
          | "client_billing",
        status: toApiWorkflowStatus(row.status) as
          | "active"
          | "draft"
          | "inactive",
      });
      await loadWorkflows();
      setSelectedId(saved.id);
      toast.success(successTitle, saved.name);
    } catch (error) {
      toast.error(
        "Could not save workflow",
        error instanceof Error ? error.message : "Please try again.",
      );
      void loadWorkflows();
    } finally {
      setSaving(false);
    }
  }

  async function setWorkflowStatus(row: ApprovalWorkflowRecord, status: WorkflowStatus) {
    try {
      await patchApprovalWorkflow(row.id, {
        status: toApiWorkflowStatus(status) as "active" | "draft" | "inactive",
      });
      await loadWorkflows();
      toast.success(
        status === "Active" ? "Workflow activated" : "Workflow deactivated",
        row.name,
      );
    } catch (error) {
      toast.error(
        "Could not update status",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function duplicateWorkflow(row: ApprovalWorkflowRecord) {
    try {
      const saved = await createApprovalWorkflow({
        name: `${row.name} (Copy)`,
        module: toApiWorkflowModule(row.module) as
          | "leave"
          | "attendance"
          | "payroll"
          | "employee_requests"
          | "expenses"
          | "recruitment"
          | "client_billing",
        description: row.description,
        appliesTo: row.appliesTo,
        stages: row.stages,
      });
      const mapped = mapApiApprovalWorkflow(saved);
      setWorkflows((prev) => [mapped, ...prev]);
      setSelectedId(mapped.id);
      toast.success("Workflow duplicated", mapped.name);
    } catch (error) {
      toast.error(
        "Could not duplicate",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function removeWorkflow(row: ApprovalWorkflowRecord) {
    try {
      await deleteApprovalWorkflow(row.id);
      toast.success("Workflow deleted", row.name);
      await loadWorkflows();
    } catch (error) {
      toast.error(
        "Could not delete",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function addStage() {
    if (!draft) return;
    const next = approvalStageRoleOptions.find(
      (role) => !draft.stages.includes(role),
    );
    if (!next) {
      toast.info(
        "Approval stages",
        "All available roles are already in this workflow.",
      );
      return;
    }
    updateDraft((row) => ({ ...row, stages: [...row.stages, next] }));
  }

  function removeStage(index: number) {
    updateDraft((row) => ({
      ...row,
      stages: row.stages.filter((_, i) => i !== index),
    }));
  }

  function moveStage(index: number, direction: -1 | 1) {
    updateDraft((row) => {
      const stages = [...row.stages];
      const target = index + direction;
      if (target < 0 || target >= stages.length) return row;
      [stages[index], stages[target]] = [stages[target], stages[index]];
      return { ...row, stages };
    });
  }

  function changeStageRole(index: number, role: ApprovalStageRole) {
    updateDraft((row) => {
      const stages = [...row.stages];
      stages[index] = role;
      return { ...row, stages };
    });
  }

  return (
    <>
      <Topbar
        breadcrumb="Administration / Approval Workflow"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Approval Workflow
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Configure who reviews and approves requests across leave,
              attendance, payroll, and other company modules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreateForm(emptyCreateForm());
              setCreateOpen(true);
            }}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            + Create Workflow
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Workflows"
            value={stats.total}
            hint={loading ? "Loading…" : "Across all modules"}
          />
          <StatCard
            label="Active"
            value={stats.active}
            hint="Currently in use"
            hintTone="success"
          />
          <StatCard
            label="Draft"
            value={stats.draft}
            hint="Not yet published"
            hintTone="warning"
          />
          <StatCard
            label="Modules Covered"
            value={stats.modules}
            hint="Leave, payroll, and more"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-navy">
                Workflow templates
              </h2>
              <p className="mt-1 text-sm text-muted">
                Select a workflow to review or adjust its approval stages.
              </p>
            </div>

            <div className="space-y-4 border-b border-border px-5 py-4">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                <label className="relative min-w-0 flex-1">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name, module or description"
                    className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-sm font-semibold text-primary hover:underline xl:shrink-0"
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <CustomSelect
                  label="Module"
                  value={moduleFilter}
                  onChange={(value) =>
                    setModuleFilter(value as WorkflowModule | "all")
                  }
                  options={[
                    { value: "all", label: "All modules" },
                    ...workflowModuleOptions.map((option) => ({
                      value: option,
                      label: option,
                    })),
                  ]}
                />
                <CustomSelect
                  label="Status"
                  value={statusFilter}
                  onChange={(value) =>
                    setStatusFilter(value as WorkflowStatus | "all")
                  }
                  options={[
                    { value: "all", label: "All statuses" },
                    ...workflowStatusOptions.map((option) => ({
                      value: option,
                      label: option,
                    })),
                  ]}
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h3 className="text-lg font-semibold text-navy">
                  {loading
                    ? "Loading workflows…"
                    : "No workflows match your filters."}
                </h3>
                {!loading ? (
                  <>
                    <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                      Try adjusting your search or clearing some filters.
                    </p>
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                    >
                      Clear filters
                    </button>
                  </>
                ) : null}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-[760px] w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-5 py-3 font-medium">Workflow</th>
                        <th className="px-5 py-3 font-medium">Module</th>
                        <th className="px-5 py-3 font-medium">Stages</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paged.map((row) => {
                        const active = row.id === selectedId;
                        return (
                          <tr
                            key={row.id}
                            className={`border-t border-border align-top ${
                              active ? "bg-primary-soft/40" : ""
                            }`}
                          >
                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => setSelectedId(row.id)}
                                className="max-w-[260px] text-left whitespace-normal"
                              >
                                <span className="block font-semibold text-navy">
                                  {row.name}
                                </span>
                                <span className="mt-1 block text-xs text-muted">
                                  {row.appliesTo}
                                </span>
                              </button>
                            </td>
                            <td className="px-5 py-4">
                              <ModulePill module={row.module} />
                            </td>
                            <td className="px-5 py-4 font-medium text-navy">
                              {row.stages.length}
                            </td>
                            <td className="px-5 py-4">
                              <StatusPill status={row.status} />
                            </td>
                            <td className="px-5 py-4">
                              <RowActionsMenu
                                aria-label={`Actions for ${row.name}`}
                                widthClassName="w-48"
                                items={[
                                  {
                                    label: "Configure Stages",
                                    onClick: () => setSelectedId(row.id),
                                  },
                                  {
                                    label:
                                      row.status === "Active"
                                        ? "Deactivate"
                                        : "Activate",
                                    onClick: () =>
                                      void setWorkflowStatus(
                                        row,
                                        row.status === "Active"
                                          ? "Inactive"
                                          : "Active",
                                      ),
                                  },
                                  {
                                    label: "Duplicate",
                                    onClick: () => void duplicateWorkflow(row),
                                  },
                                  {
                                    label: "Delete",
                                    tone: "danger",
                                    onClick: () => void removeWorkflow(row),
                                  },
                                ]}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  page={currentPage}
                  pageSize={pageSize}
                  totalItems={filtered.length}
                  itemLabel="workflows"
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                />
              </>
            )}
          </section>

          <section className="h-fit overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
            {draft ? (
              <>
                <div className="border-b border-border px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                        Selected workflow
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-navy">
                        {draft.name}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {draft.description}
                      </p>
                    </div>
                    <StatusPill status={draft.status} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ModulePill module={draft.module} />
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                      Updated {draft.updatedAt}
                    </span>
                  </div>
                </div>

                <div className="space-y-5 px-5 py-5">
                  <FieldInput
                    id="workflow-name"
                    label="Workflow name"
                    value={draft.name}
                    onChange={(value) =>
                      updateDraft((row) => ({ ...row, name: value }))
                    }
                  />
                  <FieldTextarea
                    id="workflow-description"
                    label="Description"
                    value={draft.description}
                    onChange={(value) =>
                      updateDraft((row) => ({ ...row, description: value }))
                    }
                  />
                  <FieldInput
                    id="workflow-applies-to"
                    label="Applies to"
                    value={draft.appliesTo}
                    onChange={(value) =>
                      updateDraft((row) => ({ ...row, appliesTo: value }))
                    }
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <CustomSelect
                      label="Status"
                      value={draft.status}
                      onChange={(value) =>
                        updateDraft((row) => ({
                          ...row,
                          status: value as WorkflowStatus,
                        }))
                      }
                      options={workflowStatusOptions.map((option) => ({
                        value: option,
                        label: option,
                      }))}
                    />
                    <CustomSelect
                      label="Module"
                      value={draft.module}
                      onChange={(value) =>
                        updateDraft((row) => ({
                          ...row,
                          module: value as WorkflowModule,
                        }))
                      }
                      options={workflowModuleOptions.map((option) => ({
                        value: option,
                        label: option,
                      }))}
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-navy">
                          Approval stages
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          Stages run in order from top to bottom.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addStage}
                        className="rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-surface"
                      >
                        + Add stage
                      </button>
                    </div>

                    <ol className="space-y-2">
                      {draft.stages.map((stage, index) => (
                        <li
                          key={`${stage}-${index}`}
                          className="rounded-xl border border-border bg-surface/40 p-3"
                        >
                          <div className="mb-2 flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-semibold text-navy shadow-sm">
                              {index + 1}
                            </span>
                            <span className="text-xs font-medium text-muted">
                              Stage {index + 1}
                              {index < draft.stages.length - 1
                                ? " → next"
                                : " · final"}
                            </span>
                          </div>
                          <CustomSelect
                            value={stage}
                            onChange={(value) =>
                              changeStageRole(
                                index,
                                value as ApprovalStageRole,
                              )
                            }
                            options={approvalStageRoleOptions.map((option) => ({
                              value: option,
                              label: option,
                            }))}
                          />
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => moveStage(index, -1)}
                              className="text-xs font-semibold text-muted hover:text-navy"
                            >
                              Move up
                            </button>
                            <button
                              type="button"
                              onClick={() => moveStage(index, 1)}
                              className="text-xs font-semibold text-muted hover:text-navy"
                            >
                              Move down
                            </button>
                            <button
                              type="button"
                              onClick={() => removeStage(index)}
                              className="text-xs font-semibold text-danger hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {draft.stages.length > 0 ? (
                      <p className="mt-3 text-xs text-muted">
                        Flow:{" "}
                        <span className="font-medium text-navy">
                          {draft.stages.join(" → ")}
                        </span>
                      </p>
                    ) : (
                      <p className="mt-3 text-xs text-muted">
                        Add at least one approval stage to activate this
                        workflow.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void persistWorkflow(draft)}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                  >
                    {saving ? "Saving…" : "Save workflow"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const selected =
                        workflows.find((row) => row.id === selectedId) ?? null;
                      setDraft(
                        selected
                          ? { ...selected, stages: [...selected.stages] }
                          : null,
                      );
                      toast.info("Changes discarded", "Reverted to last saved version.");
                    }}
                    className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div className="px-5 py-16 text-center">
                <h3 className="text-lg font-semibold text-navy">
                  No workflow selected
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                  Choose a workflow from the list to configure its approval
                  chain.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-lg font-semibold text-navy">Create workflow</h2>
              <p className="mt-1 text-sm text-muted">
                New workflows start as drafts until you activate them.
              </p>
            </div>
            <div className="space-y-4 px-5 py-5">
              <FieldInput
                id="create-workflow-name"
                label="Workflow name"
                required
                value={createForm.name}
                onChange={(value) =>
                  setCreateForm((prev) => ({ ...prev, name: value }))
                }
                placeholder="e.g. Sick leave approval"
              />
              <FieldSelect
                label="Module"
                value={createForm.module}
                onChange={(value) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    module: value as WorkflowModule,
                  }))
                }
                options={workflowModuleOptions}
              />
              <FieldInput
                id="create-workflow-applies"
                label="Applies to"
                value={createForm.appliesTo}
                onChange={(value) =>
                  setCreateForm((prev) => ({ ...prev, appliesTo: value }))
                }
                placeholder="e.g. All leave types"
              />
              <FieldTextarea
                id="create-workflow-description"
                label="Description"
                value={createForm.description}
                onChange={(value) =>
                  setCreateForm((prev) => ({ ...prev, description: value }))
                }
              />
              <FieldSelect
                label="Second stage"
                value={createForm.stages[1] ?? "Company HR"}
                onChange={(value) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    stages: ["Requester", value as ApprovalStageRole],
                  }))
                }
                options={approvalStageRoleOptions.filter(
                  (role) => role !== "Requester",
                )}
              />
            </div>
            <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
              <button
                type="button"
                disabled={creating}
                onClick={() => void handleCreateWorkflow()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {creating ? "Creating…" : "Create workflow"}
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "danger";
}) {
  const hintClass = {
    muted: "text-muted",
    success: "text-primary",
    warning: "text-warning",
    danger: "text-danger",
  }[hintTone];

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}
