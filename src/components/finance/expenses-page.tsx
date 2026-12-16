"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import {
  createExpenseClaim,
  listEmployees,
  listExpenseClaims,
  getExpenseClaimSummary,
  markExpenseClaimPaid,
  patchExpenseClaim,
  postExpenseClaimDecision,
  submitExpenseClaim,
  type ApiEmployeeListItem,
} from "@/lib/api";
import { uploadToCloudinary } from "@/lib/cloudinary-upload";
import {
  expenseClaimCategoryOptions,
  expenseClaimKindOptions,
  expenseClaimStatusOptions,
  mapApiExpenseClaim,
  toApiExpenseClaimCategory,
  toApiExpenseClaimKind,
  toApiExpenseClaimStatus,
  type ExpenseClaimCategory,
  type ExpenseClaimKind,
  type ExpenseClaimRecord,
  type ExpenseClaimStatus,
  type ExpenseClaimStep,
} from "@/lib/expenses";
import {
  formatAmountInput,
  formatMoney,
  parseAmount,
  toApiAmount,
} from "@/lib/money";
import { toast } from "@/lib/toast";

function StatusPill({ status }: { status: ExpenseClaimStatus }) {
  const styles: Record<ExpenseClaimStatus, string> = {
    Draft: "bg-surface text-muted",
    Pending: "bg-[#fff4e5] text-warning",
    Approved: "bg-primary-soft text-primary",
    Rejected: "bg-[#fdecee] text-danger",
    Paid: "bg-[#e8eef8] text-navy",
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

type CreateFormState = {
  kind: ExpenseClaimKind;
  employeeId: string;
  expenseDate: string;
  category: ExpenseClaimCategory;
  amount: string;
  description: string;
  notes: string;
  receiptUrl: string | null;
  receiptName: string | null;
};

function todayIso() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const emptyCreateForm = (): CreateFormState => ({
  kind: "Staff reimbursement",
  employeeId: "",
  expenseDate: todayIso(),
  category: "Travel",
  amount: "",
  description: "",
  notes: "",
  receiptUrl: null,
  receiptName: null,
});

export function ExpensesPage() {
  const { openSidebar } = useDashboardShell();
  const [rows, setRows] = useState<ExpenseClaimRecord[]>([]);
  const [employees, setEmployees] = useState<ApiEmployeeListItem[]>([]);
  const [summary, setSummary] = useState({
    draft: 0,
    pending: 0,
    approved: 0,
    paid: 0,
    open: 0,
    monthTotal: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    ExpenseClaimStatus | "all"
  >("all");
  const [kindFilter, setKindFilter] = useState<ExpenseClaimKind | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<
    ExpenseClaimCategory | "all"
  >("all");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateFormState>(emptyCreateForm);
  const [saving, setSaving] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const loadClaims = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, listRes] = await Promise.all([
        getExpenseClaimSummary(),
        listExpenseClaims({
          status:
            statusFilter !== "all"
              ? toApiExpenseClaimStatus(statusFilter)
              : undefined,
          kind:
            kindFilter !== "all" ? toApiExpenseClaimKind(kindFilter) : undefined,
          category:
            categoryFilter !== "all"
              ? toApiExpenseClaimCategory(categoryFilter)
              : undefined,
          search: search.trim() || undefined,
        }),
      ]);
      setSummary(summaryRes);
      setRows(listRes.items.map(mapApiExpenseClaim));
    } catch (error) {
      toast.error(
        "Unable to load expenses",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, kindFilter, search, statusFilter]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  useEffect(() => {
    void listEmployees({ status: "active" })
      .then((items) => setEmployees(items))
      .catch(() => setEmployees([]));
  }, []);

  const detail = useMemo(
    () => rows.find((row) => row.id === detailId) ?? null,
    [detailId, rows],
  );

  const monthTotalLabel = useMemo(
    () => formatMoney(summary.monthTotal, "NGN"),
    [summary.monthTotal],
  );

  function canActOn(row: ExpenseClaimRecord) {
    return (row.approvalSteps ?? []).some((step) => step.status === "current");
  }

  async function applyDecision(id: string, decision: "approve" | "reject") {
    try {
      const updated = await postExpenseClaimDecision(id, { decision });
      const mapped = mapApiExpenseClaim(updated);
      setRows((prev) => prev.map((row) => (row.id === mapped.id ? mapped : row)));
      toast.success(
        decision === "approve" ? "Step approved" : "Claim rejected",
        decision === "approve"
          ? "The approval chain will move to the next stage, or complete."
          : "The expense claim has been rejected.",
      );
      void loadClaims();
    } catch (error) {
      toast.error(
        "Unable to update claim",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function handleSubmitClaim(id: string) {
    try {
      const updated = await submitExpenseClaim(id);
      const mapped = mapApiExpenseClaim(updated);
      setRows((prev) => prev.map((row) => (row.id === mapped.id ? mapped : row)));
      toast.success(
        "Submitted for approval",
        "The claim is now waiting on the expense approval chain.",
      );
      void loadClaims();
    } catch (error) {
      toast.error(
        "Unable to submit claim",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function handleMarkPaid(id: string) {
    try {
      const updated = await markExpenseClaimPaid(id);
      const mapped = mapApiExpenseClaim(updated);
      setRows((prev) => prev.map((row) => (row.id === mapped.id ? mapped : row)));
      toast.success(
        mapped.kind === "Company expense" ? "Marked as settled" : "Marked as paid",
        "This expense is now closed.",
      );
      void loadClaims();
    } catch (error) {
      toast.error(
        "Unable to close expense",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function handleReceiptUpload(file: File | null) {
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const purpose =
        file.type.startsWith("image/") ? ("image" as const) : ("document" as const);
      const uploaded = await uploadToCloudinary(file, purpose);
      setCreateForm((prev) => ({
        ...prev,
        receiptUrl: uploaded.url,
        receiptName: file.name,
      }));
      toast.success("Receipt attached", file.name);
    } catch (error) {
      toast.error(
        "Receipt upload failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setUploadingReceipt(false);
    }
  }

  async function handleCreate(andSubmit: boolean) {
    const isReimbursement = createForm.kind === "Staff reimbursement";
    if (isReimbursement && !createForm.employeeId) {
      toast.error(
        "Employee required",
        "Select the staff member to reimburse.",
      );
      return;
    }
    const amountApi = toApiAmount(createForm.amount);
    const amountValue = parseAmount(createForm.amount);
    if (!amountApi || amountValue == null || amountValue <= 0) {
      toast.error("Amount required", "Enter a valid amount greater than zero.");
      return;
    }
    if (!createForm.description.trim()) {
      toast.error("Description required", "Add a short description of the expense.");
      return;
    }

    setSaving(true);
    try {
      const kind = toApiExpenseClaimKind(createForm.kind);
      let claim = await createExpenseClaim({
        kind,
        employeeId: isReimbursement
          ? createForm.employeeId
          : createForm.employeeId || undefined,
        incurredByEmployeeId:
          !isReimbursement && createForm.employeeId
            ? createForm.employeeId
            : undefined,
        expenseDate: createForm.expenseDate,
        category: toApiExpenseClaimCategory(createForm.category),
        amount: amountApi,
        description: createForm.description.trim(),
        notes: createForm.notes.trim() || undefined,
        receiptUrl: createForm.receiptUrl ?? undefined,
        receiptName: createForm.receiptName ?? undefined,
      });

      if (andSubmit) {
        claim = await submitExpenseClaim(claim.id);
      }

      const mapped = mapApiExpenseClaim(claim);
      setRows((prev) => [mapped, ...prev]);
      setCreateOpen(false);
      setCreateForm(emptyCreateForm());
      setDetailId(mapped.id);
      toast.success(
        andSubmit ? "Claim submitted" : "Draft saved",
        andSubmit
          ? "Waiting on the expense approval chain."
          : "You can attach a receipt and submit when ready.",
      );
      void loadClaims();
    } catch (error) {
      toast.error(
        "Unable to save claim",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function attachReceiptToDraft(id: string, file: File | null) {
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const purpose =
        file.type.startsWith("image/") ? ("image" as const) : ("document" as const);
      const uploaded = await uploadToCloudinary(file, purpose);
      const updated = await patchExpenseClaim(id, {
        receiptUrl: uploaded.url,
        receiptName: file.name,
      });
      const mapped = mapApiExpenseClaim(updated);
      setRows((prev) => prev.map((row) => (row.id === mapped.id ? mapped : row)));
      toast.success("Receipt attached", file.name);
    } catch (error) {
      toast.error(
        "Receipt upload failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setUploadingReceipt(false);
    }
  }

  async function saveDraftClaim(
    id: string,
    payload: {
      kind: ExpenseClaimKind;
      employeeId: string;
      expenseDate: string;
      category: ExpenseClaimCategory;
      amount: string;
      description: string;
      notes: string;
    },
  ) {
    const isReimbursement = payload.kind === "Staff reimbursement";
    if (isReimbursement && !payload.employeeId) {
      toast.error(
        "Employee required",
        "Select the staff member to reimburse.",
      );
      return;
    }
    const amountApi = toApiAmount(payload.amount);
    const amountValue = parseAmount(payload.amount);
    if (!amountApi || amountValue == null || amountValue <= 0) {
      toast.error("Amount required", "Enter a valid amount greater than zero.");
      return;
    }
    if (!payload.description.trim()) {
      toast.error("Description required", "Add a short description of the expense.");
      return;
    }

    setSaving(true);
    try {
      const updated = await patchExpenseClaim(id, {
        kind: toApiExpenseClaimKind(payload.kind),
        employeeId: payload.employeeId || null,
        expenseDate: payload.expenseDate,
        category: toApiExpenseClaimCategory(payload.category),
        amount: amountApi,
        description: payload.description.trim(),
        notes: payload.notes.trim() || null,
      });
      const mapped = mapApiExpenseClaim(updated);
      setRows((prev) => prev.map((row) => (row.id === mapped.id ? mapped : row)));
      toast.success("Draft saved", "You can submit when ready.");
    } catch (error) {
      toast.error(
        "Unable to save draft",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function rowActions(row: ExpenseClaimRecord): RowActionItem[] {
    const items: RowActionItem[] = [
      {
        label: "View details",
        onClick: () => setDetailId(row.id),
      },
    ];

    if (row.status === "Draft") {
      items.push({
        label: "Submit for approval",
        onClick: () => void handleSubmitClaim(row.id),
      });
    }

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

    if (row.status === "Approved") {
      items.push({
        label:
          row.kind === "Company expense" ? "Mark as settled" : "Mark as paid",
        separatorBefore: true,
        onClick: () => void handleMarkPaid(row.id),
      });
    }

    return items;
  }

  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    kindFilter !== "all" ||
    categoryFilter !== "all";

  return (
    <>
      <Topbar
        breadcrumb="Payroll & Finance / Expenses"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Expenses
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Track staff reimbursements and company spend — attach receipts,
              approve, then pay or settle.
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
              onClick={() => {
                setCreateForm(emptyCreateForm());
                setCreateOpen(true);
              }}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              New claim
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Draft"
            value={String(summary.draft)}
            hint="Not submitted yet"
            tone="muted"
          />
          <StatCard
            label="Pending"
            value={String(summary.pending)}
            hint="Awaiting approval"
            tone="warning"
          />
          <StatCard
            label="Approved"
            value={String(summary.approved)}
            hint="Ready to pay"
            tone="success"
          />
          <StatCard
            label="This month"
            value={monthTotalLabel}
            hint={`${summary.paid} paid`}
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
                placeholder="Search employee, reference, or description"
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <CustomSelect
                label="Status"
                value={statusFilter}
                onChange={(value) =>
                  setStatusFilter(value as ExpenseClaimStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  ...expenseClaimStatusOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Type"
                value={kindFilter}
                onChange={(value) =>
                  setKindFilter(value as ExpenseClaimKind | "all")
                }
                options={[
                  { value: "all", label: "All types" },
                  ...expenseClaimKindOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Category"
                value={categoryFilter}
                onChange={(value) =>
                  setCategoryFilter(value as ExpenseClaimCategory | "all")
                }
                options={[
                  { value: "all", label: "All categories" },
                  ...expenseClaimCategoryOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-muted">Loading expenses…</p>
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              variant="billing"
              title={
                hasFilters
                  ? "No expenses match your filters"
                  : "No expenses yet"
              }
              description={
                hasFilters
                  ? "Try adjusting search or clearing some filters."
                  : "Log a staff reimbursement or company expense, attach a receipt, and submit for approval."
              }
              actionLabel={hasFilters ? undefined : "New claim"}
              onAction={
                hasFilters
                  ? undefined
                  : () => {
                      setCreateForm(emptyCreateForm());
                      setCreateOpen(true);
                    }
              }
            />
          ) : (
            <div className="max-h-[34rem] min-w-0 overflow-auto">
              <table className="w-full min-w-[1020px] text-left text-sm whitespace-nowrap">
                <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">For</th>
                    <th className="px-5 py-3 font-medium">Reference</th>
                    <th className="px-5 py-3 font-medium">Type</th>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Amount</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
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
                      <td className="px-5 py-3.5 text-navy">{row.kind}</td>
                      <td className="px-5 py-3.5 text-navy">{row.category}</td>
                      <td className="px-5 py-3.5 font-semibold text-navy">
                        {row.amountLabel}
                      </td>
                      <td className="px-5 py-3.5 text-muted">
                        {row.expenseDateLabel}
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

      {createOpen ? (
        <CreateClaimModal
          form={createForm}
          employees={employees}
          saving={saving}
          uploadingReceipt={uploadingReceipt}
          onChange={setCreateForm}
          onClose={() => setCreateOpen(false)}
          onUpload={(file) => void handleReceiptUpload(file)}
          onSaveDraft={() => void handleCreate(false)}
          onSubmit={() => void handleCreate(true)}
        />
      ) : null}

      {detail ? (
        <ClaimDetailModal
          record={detail}
          employees={employees}
          saving={saving}
          uploadingReceipt={uploadingReceipt}
          onClose={() => setDetailId(null)}
          onSaveDraft={(payload) => void saveDraftClaim(detail.id, payload)}
          onSubmit={() => void handleSubmitClaim(detail.id)}
          onApprove={() => void applyDecision(detail.id, "approve")}
          onReject={() => void applyDecision(detail.id, "reject")}
          onMarkPaid={() => void handleMarkPaid(detail.id)}
          onAttachReceipt={(file) => void attachReceiptToDraft(detail.id, file)}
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

function CreateClaimModal({
  form,
  employees,
  saving,
  uploadingReceipt,
  onChange,
  onClose,
  onUpload,
  onSaveDraft,
  onSubmit,
}: {
  form: CreateFormState;
  employees: ApiEmployeeListItem[];
  saving: boolean;
  uploadingReceipt: boolean;
  onChange: (next: CreateFormState) => void;
  onClose: () => void;
  onUpload: (file: File | null) => void;
  onSaveDraft: () => void;
  onSubmit: () => void;
}) {
  const employeeOptions = employees.map((employee) => ({
    value: employee.id,
    label: `${`${employee.firstName} ${employee.lastName}`.trim()} (${employee.employeeNumber})`,
  }));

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
            <h3 className="text-lg font-semibold text-navy">New expense</h3>
            <p className="mt-1 text-sm text-muted">
              Staff reimbursement or company spend — save as draft or submit.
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

        <div className="space-y-4 overflow-y-auto p-6">
          <CustomSelect
            label="Expense type"
            value={form.kind}
            onChange={(value) =>
              onChange({ ...form, kind: value as ExpenseClaimKind })
            }
            options={expenseClaimKindOptions.map((option) => ({
              value: option,
              label: option,
            }))}
          />
          <CustomSelect
            label={
              form.kind === "Staff reimbursement"
                ? "Employee to reimburse"
                : "Incurred by (optional)"
            }
            value={form.employeeId}
            onChange={(value) => onChange({ ...form, employeeId: value })}
            options={[
              {
                value: "",
                label:
                  form.kind === "Staff reimbursement"
                    ? "Select employee"
                    : "No specific employee",
              },
              ...employeeOptions,
            ]}
          />
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
              Expense date
            </span>
            <input
              type="date"
              value={form.expenseDate}
              onChange={(event) =>
                onChange({ ...form, expenseDate: event.target.value })
              }
              className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <CustomSelect
            label="Category"
            value={form.category}
            onChange={(value) =>
              onChange({
                ...form,
                category: value as ExpenseClaimCategory,
              })
            }
            options={expenseClaimCategoryOptions.map((option) => ({
              value: option,
              label: option,
            }))}
          />
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
              Amount (₦)
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={form.amount}
              onChange={(event) =>
                onChange({
                  ...form,
                  amount: formatAmountInput(event.target.value),
                })
              }
              onBlur={() => {
                const normalized = toApiAmount(form.amount);
                if (!normalized) return;
                onChange({
                  ...form,
                  amount: formatAmountInput(normalized),
                });
              }}
              placeholder="1,000.00"
              className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
              Description
            </span>
            <textarea
              value={form.description}
              onChange={(event) =>
                onChange({ ...form, description: event.target.value })
              }
              rows={3}
              placeholder="What was this expense for?"
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
              Receipt
            </span>
            <input
              type="file"
              accept="image/*,.pdf"
              disabled={uploadingReceipt}
              onChange={(event) =>
                onUpload(event.target.files?.[0] ?? null)
              }
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-primary-hover"
            />
            {form.receiptName ? (
              <p className="mt-2 text-xs text-primary">{form.receiptName}</p>
            ) : uploadingReceipt ? (
              <p className="mt-2 text-xs text-muted">Uploading…</p>
            ) : null}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
              Notes (optional)
            </span>
            <textarea
              value={form.notes}
              onChange={(event) =>
                onChange({ ...form, notes: event.target.value })
              }
              rows={2}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveDraft}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Save draft
          </button>
          <button
            type="button"
            disabled={saving || uploadingReceipt}
            onClick={onSubmit}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Saving…" : "Submit for approval"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ClaimDetailModal({
  record,
  employees,
  saving,
  uploadingReceipt,
  onClose,
  onSaveDraft,
  onSubmit,
  onApprove,
  onReject,
  onMarkPaid,
  onAttachReceipt,
}: {
  record: ExpenseClaimRecord;
  employees: ApiEmployeeListItem[];
  saving: boolean;
  uploadingReceipt: boolean;
  onClose: () => void;
  onSaveDraft: (payload: {
    kind: ExpenseClaimKind;
    employeeId: string;
    expenseDate: string;
    category: ExpenseClaimCategory;
    amount: string;
    description: string;
    notes: string;
  }) => void;
  onSubmit: () => void;
  onApprove: () => void;
  onReject: () => void;
  onMarkPaid: () => void;
  onAttachReceipt: (file: File | null) => void;
}) {
  const steps = record.approvalSteps ?? [];
  const canAct = steps.some((step) => step.status === "current");
  const canEditDraft = record.status === "Draft";
  const [kind, setKind] = useState<ExpenseClaimKind>(record.kind);
  const [employeeId, setEmployeeId] = useState(record.employeeId ?? "");
  const [expenseDate, setExpenseDate] = useState(record.expenseDate);
  const [category, setCategory] = useState<ExpenseClaimCategory>(
    record.category,
  );
  const [amount, setAmount] = useState(
    formatAmountInput(record.amount.toFixed(2)),
  );
  const [description, setDescription] = useState(record.description);
  const [notes, setNotes] = useState(record.notes ?? "");

  useEffect(() => {
    setKind(record.kind);
    setEmployeeId(record.employeeId ?? "");
    setExpenseDate(record.expenseDate);
    setCategory(record.category);
    setAmount(formatAmountInput(record.amount.toFixed(2)));
    setDescription(record.description);
    setNotes(record.notes ?? "");
  }, [record]);

  const employeeOptions = employees.map((employee) => ({
    value: employee.id,
    label: `${`${employee.firstName} ${employee.lastName}`.trim()} (${employee.employeeNumber})`,
  }));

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
              {record.employeeName} · {record.category}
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
              <p className="font-semibold text-navy">{record.employeeName}</p>
              <p className="text-xs text-muted">
                {record.jobTitle} · {record.employeeNumber}
              </p>
              <p className="text-xs text-muted">
                {record.clientName ?? "Internal"} · {record.workLocation}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <StatusPill status={record.status} />
            <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
              {record.kind}
            </span>
            <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
              {record.amountLabel}
            </span>
          </div>

          {canEditDraft ? (
            <div className="mt-5 space-y-4">
              <CustomSelect
                label="Expense type"
                value={kind}
                onChange={(value) => setKind(value as ExpenseClaimKind)}
                options={expenseClaimKindOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <CustomSelect
                label={
                  kind === "Staff reimbursement"
                    ? "Employee to reimburse"
                    : "Incurred by (optional)"
                }
                value={employeeId}
                onChange={setEmployeeId}
                options={[
                  {
                    value: "",
                    label:
                      kind === "Staff reimbursement"
                        ? "Select employee"
                        : "No specific employee",
                  },
                  ...employeeOptions,
                ]}
              />
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
                  Expense date
                </span>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(event) => setExpenseDate(event.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>
              <CustomSelect
                label="Category"
                value={category}
                onChange={(value) =>
                  setCategory(value as ExpenseClaimCategory)
                }
                options={expenseClaimCategoryOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
                  Amount (₦)
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(event) =>
                    setAmount(formatAmountInput(event.target.value))
                  }
                  onBlur={() => {
                    const normalized = toApiAmount(amount);
                    if (!normalized) return;
                    setAmount(formatAmountInput(normalized));
                  }}
                  className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
                  Description
                </span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
                  Notes (optional)
                </span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>
            </div>
          ) : (
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <DetailTile
                label="Expense date"
                value={record.expenseDateLabel}
              />
              <DetailTile label="Category" value={record.category} />
              <DetailTile
                label="Submitted"
                value={record.submittedLabel ?? "Not submitted"}
              />
              <DetailTile
                label="Assigned to"
                value={record.assignedTo ?? "—"}
              />
              <DetailTile
                label="Description"
                value={record.description}
                multiline
              />
              {record.notes ? (
                <DetailTile label="Notes" value={record.notes} multiline />
              ) : null}
              <DetailTile label="Workflow" value={record.workflowName} />
              {record.paidLabel ? (
                <DetailTile label="Paid" value={record.paidLabel} />
              ) : null}
            </dl>
          )}

          <div className="mt-5 rounded-xl border border-border bg-surface/50 px-4 py-4">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              Receipt
            </p>
            {record.receiptUrl ? (
              <a
                href={record.receiptUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex text-sm font-semibold text-primary hover:underline"
              >
                {record.receiptName ?? "View receipt"}
              </a>
            ) : canEditDraft ? (
              <label className="mt-2 block">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={uploadingReceipt}
                  onChange={(event) =>
                    onAttachReceipt(event.target.files?.[0] ?? null)
                  }
                  className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                />
                {uploadingReceipt ? (
                  <p className="mt-2 text-xs text-muted">Uploading…</p>
                ) : (
                  <p className="mt-2 text-xs text-muted">
                    Attach a receipt before submitting.
                  </p>
                )}
              </label>
            ) : (
              <p className="mt-2 text-sm text-muted">No receipt attached.</p>
            )}
            {canEditDraft && record.receiptUrl ? (
              <label className="mt-3 block">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={uploadingReceipt}
                  onChange={(event) =>
                    onAttachReceipt(event.target.files?.[0] ?? null)
                  }
                  className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                />
                <p className="mt-2 text-xs text-muted">Replace receipt</p>
              </label>
            ) : null}
          </div>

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
            {canEditDraft ? (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    onSaveDraft({
                      kind,
                      employeeId,
                      expenseDate,
                      category,
                      amount,
                      description,
                      notes,
                    })
                  }
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save draft"}
                </button>
                <button
                  type="button"
                  disabled={saving || uploadingReceipt}
                  onClick={onSubmit}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                >
                  Submit for approval
                </button>
              </>
            ) : null}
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
            {record.status === "Approved" ? (
              <button
                type="button"
                onClick={onMarkPaid}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                {record.kind === "Company expense"
                  ? "Mark as settled"
                  : "Mark as paid"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function ApprovalStepItem({ step }: { step: ExpenseClaimStep }) {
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
