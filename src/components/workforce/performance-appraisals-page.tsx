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
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createAppraisal,
  createPerformanceGoal,
  createReviewCycle,
  getPerformanceSummary,
  listAppraisals,
  listEmployees,
  listPerformanceGoals,
  listPerformanceReviewers,
  listReviewCycles,
  sendReviewCycleReminders,
  updateAppraisal,
  updatePerformanceGoal,
  updateReviewCycle,
  type ApiAppraisalStatus,
  type ApiEmployeeListItem,
  type ApiPerformanceMember,
  type ApiPerformanceSummary,
  type ApiReviewCycleStatus,
} from "@/lib/api";
import {
  appraisalStatusOptions,
  appraisalTypeOptions,
  goalStatusOptions,
  performanceTabs,
  reviewCycleStatusOptions,
  type AppraisalRecommendation,
  type AppraisalStatus,
  type AppraisalType,
  type GoalStatus,
  type PerformanceTab,
  type ReviewCycleStatus,
} from "@/lib/demo-performance";
import {
  appraisalStatusLabel,
  cycleStatusLabel,
  mapAppraisal,
  mapCycle,
  mapGoal,
  toApiGoalStatus,
  toApiRecommendation,
  toApiType,
  type AppraisalView,
  type CycleView,
  type GoalView,
} from "@/lib/performance-map";
import { toast } from "@/lib/toast";

function AppraisalStatusPill({ status }: { status: AppraisalStatus }) {
  const styles: Record<AppraisalStatus, string> = {
    "Not started": "bg-surface text-muted",
    "Self-review": "bg-[#eef2ff] text-[#2857FF]",
    "Supervisor review": "bg-[#fff4e5] text-warning",
    "HR calibration": "bg-[#e8eef8] text-navy",
    Completed: "bg-primary-soft text-primary",
    Overdue: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function GoalStatusPill({ status }: { status: GoalStatus }) {
  const styles: Record<GoalStatus, string> = {
    "On track": "bg-primary-soft text-primary",
    "At risk": "bg-[#fff4e5] text-warning",
    Behind: "bg-[#fdecee] text-danger",
    Completed: "bg-[#e8eef8] text-navy",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function CycleStatusPill({ status }: { status: ReviewCycleStatus }) {
  const styles: Record<ReviewCycleStatus, string> = {
    Draft: "bg-surface text-muted",
    Active: "bg-primary-soft text-primary",
    Closing: "bg-[#fff4e5] text-warning",
    Closed: "bg-[#e8eef8] text-navy",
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

function scoreLabel(score: number | null) {
  if (score == null) return "—";
  return score.toFixed(1);
}

export function PerformanceAppraisalsPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<PerformanceTab>("appraisals");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AppraisalStatus | "all">(
    "all",
  );
  const [cycleFilter, setCycleFilter] = useState("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [goalStatus, setGoalStatus] = useState<GoalStatus | "all">("all");
  const [cycleStatus, setCycleStatus] = useState<ReviewCycleStatus | "all">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailAppraisal, setDetailAppraisal] =
    useState<AppraisalView | null>(null);
  const [detailGoal, setDetailGoal] = useState<GoalView | null>(null);
  const [detailCycle, setDetailCycle] = useState<CycleView | null>(null);
  const [appraisals, setAppraisals] = useState<AppraisalView[]>([]);
  const [goals, setGoals] = useState<GoalView[]>([]);
  const [cycles, setCycles] = useState<CycleView[]>([]);
  const [employees, setEmployees] = useState<ApiEmployeeListItem[]>([]);
  // Eligible reviewers/owners. Only HR-level users can load this list, so a
  // successful response also tells us the user may create cycles, goals and appraisals.
  const [members, setMembers] = useState<ApiPerformanceMember[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [stats, setStats] = useState<ApiPerformanceSummary>({
    inReview: 0,
    overdue: 0,
    completed: 0,
    average: 0,
    total: 0,
  });
  const [compose, setCompose] = useState<
    null | "appraisal" | "goal" | "cycle" | "calibrate" | "goal-progress"
  >(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [appraisalRes, goalRes, cycleRes, summary] = await Promise.all([
      listAppraisals(),
      listPerformanceGoals(),
      listReviewCycles(),
      getPerformanceSummary(),
    ]);
    setAppraisals(appraisalRes.items.map(mapAppraisal));
    setGoals(goalRes.items.map(mapGoal));
    setCycles(cycleRes.items.map(mapCycle));
    setStats(summary);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
        const [staff, eligible] = await Promise.all([
          listEmployees({ status: "active" })
            .then((rows) => rows.filter((row) => row.category !== "candidate"))
            .catch(() => [] as ApiEmployeeListItem[]),
          listPerformanceReviewers().catch(() => null),
        ]);
        if (!cancelled) {
          setEmployees(staff);
          setMembers(eligible?.items ?? []);
          setCanManage(eligible !== null);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load performance",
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

  const clients = useMemo(() => {
    const names = [
      ...appraisals.map((row) => row.clientCompany),
      ...goals.map((row) => row.clientCompany),
    ].filter((value): value is string => Boolean(value));
    return Array.from(new Set(names)).sort();
  }, [appraisals, goals]);

  const filteredAppraisals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appraisals.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (cycleFilter !== "all" && row.cycleId !== cycleFilter) return false;
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== clientCompany
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.employeeNumber.toLowerCase().includes(q) ||
        row.reference.toLowerCase().includes(q) ||
        row.reviewer.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [appraisals, search, statusFilter, cycleFilter, clientCompany]);

  const filteredGoals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return goals.filter((row) => {
      if (goalStatus !== "all" && row.status !== goalStatus) return false;
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== clientCompany
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.title.toLowerCase().includes(q) ||
        row.owner.toLowerCase().includes(q)
      );
    });
  }, [goals, search, goalStatus, clientCompany]);

  const filteredCycles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cycles.filter((row) => {
      if (cycleStatus !== "all" && row.status !== cycleStatus) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.population.toLowerCase().includes(q) ||
        row.template.toLowerCase().includes(q)
      );
    });
  }, [cycles, search, cycleStatus]);

  const pagedAppraisals = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAppraisals.slice(start, start + pageSize);
  }, [filteredAppraisals, page, pageSize]);

  const pagedGoals = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredGoals.slice(start, start + pageSize);
  }, [filteredGoals, page, pageSize]);

  const pagedCycles = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCycles.slice(start, start + pageSize);
  }, [filteredCycles, page, pageSize]);

  const totalItems =
    tab === "appraisals"
      ? filteredAppraisals.length
      : tab === "goals"
        ? filteredGoals.length
        : filteredCycles.length;

  useEffect(() => {
    setPage(1);
  }, [
    tab,
    search,
    statusFilter,
    cycleFilter,
    clientCompany,
    goalStatus,
    cycleStatus,
    pageSize,
  ]);

  function exportCsv(rows: AppraisalView[]) {
    const header = [
      "Reference",
      "Employee",
      "Number",
      "Cycle",
      "Type",
      "Status",
      "Score",
      "Reviewer",
      "Due",
    ];
    const lines = rows.map((row) =>
      [
        row.reference,
        row.employeeName,
        row.employeeNumber,
        row.cycleName,
        row.type,
        row.status,
        row.overallScore ?? "",
        row.reviewer,
        row.dueLabel,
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
    link.download = "performance-appraisals.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function appraisalActions(row: AppraisalView): RowActionItem[] {
    return [
      {
        label: "View details",
        onClick: () => setDetailAppraisal(row),
      },
      {
        label: "View employee",
        onClick: () =>
          router.push(
            `/employees?employee=${encodeURIComponent(row.employeeNumber)}`,
          ),
      },
      ...(row.canEdit
        ? [
            {
              label: "Review & calibrate",
              onClick: () => {
                setDetailAppraisal(row);
                setCompose("calibrate");
              },
            },
          ]
        : []),
      {
        label: "Open in Messages",
        separatorBefore: true,
        onClick: () => router.push("/messages"),
      },
    ];
  }

  function goalActions(row: GoalView): RowActionItem[] {
    return [
      { label: "View details", onClick: () => setDetailGoal(row) },
      {
        label: "View employee",
        onClick: () =>
          router.push(
            `/employees?employee=${encodeURIComponent(row.employeeNumber)}`,
          ),
      },
      ...(row.canEdit
        ? [
            {
              label: "Update progress",
              onClick: () => {
                setDetailGoal(row);
                setCompose("goal-progress");
              },
            },
          ]
        : []),
    ];
  }

  async function changeCycleStatus(row: CycleView, status: ApiReviewCycleStatus) {
    try {
      await updateReviewCycle(row.id, { status });
      toast.success("Cycle updated", `${row.name} is now ${cycleStatusLabel(status)}.`);
      await refresh();
    } catch (error) {
      toast.error(
        "Unable to update cycle",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  const CYCLE_ACTION_LABEL: Record<ApiReviewCycleStatus, string> = {
    draft: "Move to draft",
    active: "Activate cycle",
    closing: "Start closing",
    closed: "Close cycle",
  };

  function cycleActions(row: CycleView): RowActionItem[] {
    return [
      { label: "View details", onClick: () => setDetailCycle(row) },
      {
        label: "Open appraisals",
        onClick: () => {
          setTab("appraisals");
          setCycleFilter(row.id);
        },
      },
      ...row.nextStatuses.map((status) => ({
        label:
          status === "active" && row.status === "Closing"
            ? "Reopen cycle"
            : CYCLE_ACTION_LABEL[status],
        separatorBefore: status === row.nextStatuses[0],
        onClick: () => void changeCycleStatus(row, status),
      })),
      ...(canManage && row.status !== "Closed"
        ? [
            {
              label: "Send reminders",
              onClick: () => void sendReminders(row),
            },
          ]
        : []),
    ];
  }

  async function sendReminders(row: CycleView) {
    try {
      const result = await sendReviewCycleReminders(row.id);
      if (result.pending === 0) {
        toast.success("Nothing to chase", `Every appraisal in ${row.name} is completed.`);
        return;
      }
      const parts = [
        result.notified > 0
          ? `${result.notified} reviewer${result.notified === 1 ? "" : "s"} reminded`
          : "No new reminders sent",
      ];
      if (result.skippedRecent > 0) {
        parts.push(`${result.skippedRecent} already reminded in the last 24h`);
      }
      if (result.withoutReviewer > 0) {
        parts.push(`${result.withoutReviewer} appraisal(s) have no linked reviewer`);
      }
      toast.success("Reminders sent", `${parts.join(" · ")}.`);
    } catch (error) {
      toast.error(
        "Unable to send reminders",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Workforce Operations / Performance & Appraisals"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Performance & Appraisals
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Review cycles, goals, and ratings for internal staff and
              outsourced teams at client sites.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            {canManage ? (
              <>
                <button
                  type="button"
                  onClick={() => setCompose("cycle")}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  New cycle
                </button>
                <button
                  type="button"
                  onClick={() => setCompose("goal")}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  New goal
                </button>
                <button
                  type="button"
                  onClick={() => setCompose("appraisal")}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  New appraisal
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => exportCsv(filteredAppraisals)}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Export
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="In review"
            value={String(stats.inReview)}
            hint="Self, supervisor, or HR"
            tone="warning"
          />
          <StatCard
            label="Overdue"
            value={String(stats.overdue)}
            hint="Past reviewer due date"
            tone="danger"
          />
          <StatCard
            label="Completed"
            value={String(stats.completed)}
            hint="Closed packets"
            tone="success"
          />
          <StatCard
            label="Avg. rating"
            value={stats.average.toFixed(1)}
            hint="Out of 5.0"
            tone="muted"
          />
        </div>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-5">
            {performanceTabs.map((item) => (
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
                  tab === "cycles"
                    ? "Search cycle, population, or template"
                    : tab === "goals"
                      ? "Search goal, employee, or owner"
                      : "Search employee, reference, or reviewer"
                }
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {tab === "appraisals" ? (
                <>
                  <CustomSelect
                    label="Status"
                    value={statusFilter}
                    onChange={(value) =>
                      setStatusFilter(value as AppraisalStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      ...appraisalStatusOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Cycle"
                    value={cycleFilter}
                    onChange={setCycleFilter}
                    options={[
                      { value: "all", label: "All cycles" },
                      ...cycles.map((cycle) => ({
                        value: cycle.id,
                        label: cycle.name,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Client / scope"
                    value={clientCompany}
                    onChange={setClientCompany}
                    options={[
                      { value: "all", label: "All scopes" },
                      { value: "internal", label: "Internal only" },
                      ...clients.map((name) => ({ value: name, label: name })),
                    ]}
                  />
                </>
              ) : null}
              {tab === "goals" ? (
                <div className="grid grid-cols-1 gap-3 sm:col-span-3 sm:grid-cols-2">
                  <CustomSelect
                    label="Status"
                    value={goalStatus}
                    onChange={(value) =>
                      setGoalStatus(value as GoalStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      ...goalStatusOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Client / scope"
                    value={clientCompany}
                    onChange={setClientCompany}
                    options={[
                      { value: "all", label: "All scopes" },
                      { value: "internal", label: "Internal only" },
                      ...clients.map((name) => ({ value: name, label: name })),
                    ]}
                  />
                </div>
              ) : null}
              {tab === "cycles" ? (
                <CustomSelect
                  label="Status"
                  value={cycleStatus}
                  onChange={(value) =>
                    setCycleStatus(value as ReviewCycleStatus | "all")
                  }
                  options={[
                    { value: "all", label: "All statuses" },
                    ...reviewCycleStatusOptions.map((option) => ({
                      value: option,
                      label: option,
                    })),
                  ]}
                />
              ) : null}
            </div>
          </div>

          {tab === "appraisals" ? (
            <AppraisalTable
              rows={pagedAppraisals}
              empty={filteredAppraisals.length === 0}
              actions={appraisalActions}
              onSelect={setDetailAppraisal}
            />
          ) : null}
          {tab === "goals" ? (
            <GoalTable
              rows={pagedGoals}
              empty={filteredGoals.length === 0}
              actions={goalActions}
              onSelect={setDetailGoal}
            />
          ) : null}
          {tab === "cycles" ? (
            <CycleTable
              rows={pagedCycles}
              empty={filteredCycles.length === 0}
              actions={cycleActions}
              onSelect={setDetailCycle}
            />
          ) : null}

          {totalItems > 0 ? (
            <TablePagination
              page={page}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              itemLabel={
                tab === "appraisals"
                  ? "appraisals"
                  : tab === "goals"
                    ? "goals"
                    : "cycles"
              }
            />
          ) : null}
        </section>
      </div>

      {detailAppraisal && compose !== "calibrate" ? (
        <AppraisalDetailModal
          record={detailAppraisal}
          onClose={() => setDetailAppraisal(null)}
          onCalibrate={() => setCompose("calibrate")}
        />
      ) : null}
      {detailGoal && compose !== "goal-progress" ? (
        <GoalDetailModal
          record={detailGoal}
          onClose={() => setDetailGoal(null)}
          onUpdateProgress={() => setCompose("goal-progress")}
        />
      ) : null}
      {detailCycle ? (
        <CycleDetailModal
          record={detailCycle}
          onClose={() => setDetailCycle(null)}
          onOpenAppraisals={() => {
            setCycleFilter(detailCycle.id);
            setTab("appraisals");
            setDetailCycle(null);
          }}
        />
      ) : null}
      {compose === "appraisal" ? (
        <CreateAppraisalModal
          employees={employees}
          members={members}
          cycles={cycles.filter((cycle) => cycle.acceptsAppraisals)}
          onClose={() => setCompose(null)}
          onCreated={async () => {
            setCompose(null);
            await refresh();
          }}
        />
      ) : null}
      {compose === "goal" ? (
        <CreateGoalModal
          employees={employees}
          members={members}
          onClose={() => setCompose(null)}
          onCreated={async () => {
            setCompose(null);
            await refresh();
          }}
        />
      ) : null}
      {compose === "cycle" ? (
        <CreateCycleModal
          onClose={() => setCompose(null)}
          onCreated={async () => {
            setCompose(null);
            await refresh();
          }}
        />
      ) : null}
      {compose === "calibrate" && detailAppraisal ? (
        <CalibrateAppraisalModal
          record={detailAppraisal}
          members={members}
          onClose={() => setCompose(null)}
          onSaved={async (updated) => {
            setCompose(null);
            setDetailAppraisal(updated);
            await refresh();
          }}
        />
      ) : null}
      {compose === "goal-progress" && detailGoal ? (
        <UpdateGoalProgressModal
          record={detailGoal}
          onClose={() => setCompose(null)}
          onSaved={async (updated) => {
            setCompose(null);
            setDetailGoal(updated);
            await refresh();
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

function AppraisalTable({
  rows,
  empty,
  actions,
  onSelect,
}: {
  rows: AppraisalView[];
  empty: boolean;
  actions: (row: AppraisalView) => RowActionItem[];
  onSelect: (row: AppraisalView) => void;
}) {
  if (empty) {
    return <EmptyList message="No appraisals match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[960px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Employee</th>
            <th className="px-5 py-3 font-medium">Reference</th>
            <th className="px-5 py-3 font-medium">Cycle</th>
            <th className="px-5 py-3 font-medium">Type</th>
            <th className="px-5 py-3 font-medium">Rating</th>
            <th className="px-5 py-3 font-medium">Reviewer</th>
            <th className="px-5 py-3 font-medium">Due</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onSelect(row)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar initials={row.initials} accent={row.accent} />
                  <div>
                    <p className="font-semibold text-navy">{row.employeeName}</p>
                    <p className="text-xs text-muted">
                      {row.clientCompany ?? "Internal"} · {row.jobTitle}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-3.5 font-medium text-navy">
                {row.reference}
              </td>
              <td className="px-5 py-3.5 text-muted">{row.cycleName}</td>
              <td className="px-5 py-3.5 text-navy">{row.type}</td>
              <td className="px-5 py-3.5 font-semibold text-navy">
                {scoreLabel(row.overallScore)}
              </td>
              <td className="px-5 py-3.5 text-muted">{row.reviewer}</td>
              <td className="px-5 py-3.5 text-muted">{row.dueLabel}</td>
              <td className="px-5 py-3.5">
                <AppraisalStatusPill status={row.status} />
              </td>
              <td
                className="px-5 py-3.5 text-right"
                onClick={(event) => event.stopPropagation()}
              >
                <RowActionsMenu
                  aria-label={`Actions for ${row.reference}`}
                  widthClassName="w-52"
                  items={actions(row)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GoalTable({
  rows,
  empty,
  actions,
  onSelect,
}: {
  rows: GoalView[];
  empty: boolean;
  actions: (row: GoalView) => RowActionItem[];
  onSelect: (row: GoalView) => void;
}) {
  if (empty) {
    return <EmptyList message="No goals match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[880px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Employee</th>
            <th className="px-5 py-3 font-medium">Goal</th>
            <th className="px-5 py-3 font-medium">Progress</th>
            <th className="px-5 py-3 font-medium">Owner</th>
            <th className="px-5 py-3 font-medium">Due</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onSelect(row)}
              className="cursor-pointer border-t border-border transition hover:bg-surface"
            >
              <td className="px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar initials={row.initials} accent={row.accent} />
                  <div>
                    <p className="font-semibold text-navy">{row.employeeName}</p>
                    <p className="text-xs text-muted">
                      {row.clientCompany ?? "Internal"}
                    </p>
                  </div>
                </div>
              </td>
              <td className="max-w-[280px] truncate px-5 py-3.5 text-navy">
                {row.title}
              </td>
              <td className="px-5 py-3.5">
                <ProgressBar value={row.progress} />
              </td>
              <td className="px-5 py-3.5 text-muted">{row.owner}</td>
              <td className="px-5 py-3.5 text-muted">{row.dueLabel}</td>
              <td className="px-5 py-3.5">
                <GoalStatusPill status={row.status} />
              </td>
              <td
                className="px-5 py-3.5 text-right"
                onClick={(event) => event.stopPropagation()}
              >
                <RowActionsMenu
                  aria-label={`Actions for ${row.title}`}
                  widthClassName="w-52"
                  items={actions(row)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CycleTable({
  rows,
  empty,
  actions,
  onSelect,
}: {
  rows: CycleView[];
  empty: boolean;
  actions: (row: CycleView) => RowActionItem[];
  onSelect: (row: CycleView) => void;
}) {
  if (empty) {
    return <EmptyList message="No review cycles match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[880px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Cycle</th>
            <th className="px-5 py-3 font-medium">Type</th>
            <th className="px-5 py-3 font-medium">Period</th>
            <th className="px-5 py-3 font-medium">Population</th>
            <th className="px-5 py-3 font-medium">Completion</th>
            <th className="px-5 py-3 font-medium">Due</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const rate =
              row.expectedCount > 0
                ? Math.round((row.completedCount / row.expectedCount) * 100)
                : 0;
            return (
              <tr
                key={row.id}
                onClick={() => onSelect(row)}
                className="cursor-pointer border-t border-border transition hover:bg-surface"
              >
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-navy">{row.name}</p>
                  <p className="text-xs text-muted">{row.template}</p>
                </td>
                <td className="px-5 py-3.5 text-navy">{row.type}</td>
                <td className="px-5 py-3.5 text-muted">{row.periodLabel}</td>
                <td className="px-5 py-3.5 text-muted">{row.population}</td>
                <td className="px-5 py-3.5 font-semibold text-navy">
                  {row.completedCount}/{row.expectedCount} · {rate}%
                </td>
                <td className="px-5 py-3.5 text-muted">{row.dueLabel}</td>
                <td className="px-5 py-3.5">
                  <CycleStatusPill status={row.status} />
                </td>
                <td
                  className="px-5 py-3.5 text-right"
                  onClick={(event) => event.stopPropagation()}
                >
                  <RowActionsMenu
                    aria-label={`Actions for ${row.name}`}
                    widthClassName="w-52"
                    items={actions(row)}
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

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      <span className="w-8 text-xs font-semibold text-navy">{value}%</span>
    </div>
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
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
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

function AppraisalDetailModal({
  record,
  onClose,
  onCalibrate,
}: {
  record: AppraisalView;
  onClose: () => void;
  onCalibrate: () => void;
}) {
  return (
    <ModalShell
      title={record.reference}
      subtitle={`${record.cycleName} · ${record.type}`}
      onClose={onClose}
    >
      <div className="flex items-center gap-3">
        <Avatar initials={record.initials} accent={record.accent} />
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="font-semibold text-navy">{record.employeeName}</p>
            <Link
              href={`/employees?employee=${encodeURIComponent(record.employeeNumber)}`}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View employee details
            </Link>
          </div>
          <p className="text-xs text-muted">
            {record.jobTitle} · {record.employeeNumber}
          </p>
          <p className="text-xs text-muted">
            {record.clientCompany ?? "Internal"} · {record.workLocation}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <AppraisalStatusPill status={record.status} />
        <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
          {record.recommendation}
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Reviewer" value={record.reviewer} />
        <DetailTile label="Due" value={record.dueLabel} />
        <DetailTile label="Submitted" value={record.submittedLabel ?? "—"} />
        <DetailTile label="Overall rating" value={scoreLabel(record.overallScore)} />
        <DetailTile label="Summary" value={record.summary} multiline />
      </dl>

      <div className="mt-6 rounded-xl border border-border bg-surface/50 px-4 py-4">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">
          Competencies
        </p>
        <ul className="mt-3 space-y-3">
          {record.competencies.map((item) => (
            <li key={item.name}>
              <div className="flex items-center justify-between text-sm">
                <span className="text-navy">{item.name}</span>
                <span className="font-semibold text-navy">
                  {item.score > 0 ? item.score.toFixed(1) : "—"}/{item.max}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${(item.score / item.max) * 100}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {record.canEdit ? (
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={onCalibrate}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Review & calibrate
          </button>
        </div>
      ) : null}
    </ModalShell>
  );
}

function GoalDetailModal({
  record,
  onClose,
  onUpdateProgress,
}: {
  record: GoalView;
  onClose: () => void;
  onUpdateProgress: () => void;
}) {
  return (
    <ModalShell
      title={record.title}
      subtitle={`${record.employeeName} · ${record.jobTitle}`}
      onClose={onClose}
    >
      <div className="flex items-center gap-3">
        <Avatar initials={record.initials} accent={record.accent} />
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="font-semibold text-navy">{record.employeeName}</p>
            <Link
              href={`/employees?employee=${encodeURIComponent(record.employeeNumber)}`}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View employee details
            </Link>
          </div>
          <p className="text-xs text-muted">
            {record.clientCompany ?? "Internal"}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <GoalStatusPill status={record.status} />
      </div>

      <div className="mt-5">
        <ProgressBar value={record.progress} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Owner" value={record.owner} />
        <DetailTile label="Due" value={record.dueLabel} />
        <DetailTile label="Description" value={record.description} multiline />
      </dl>

      {record.canEdit ? (
        <button
          type="button"
          onClick={onUpdateProgress}
          className="mt-6 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Update progress
        </button>
      ) : null}
    </ModalShell>
  );
}

function CycleDetailModal({
  record,
  onClose,
  onOpenAppraisals,
}: {
  record: CycleView;
  onClose: () => void;
  onOpenAppraisals: () => void;
}) {
  const rate =
    record.expectedCount > 0
      ? Math.round((record.completedCount / record.expectedCount) * 100)
      : 0;

  return (
    <ModalShell
      title={record.name}
      subtitle={`${record.type} · ${record.periodLabel}`}
      onClose={onClose}
    >
      <CycleStatusPill status={record.status} />
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Population" value={record.population} />
        <DetailTile label="Due" value={record.dueLabel} />
        <DetailTile label="Template" value={record.template} />
        <DetailTile
          label="Completion"
          value={`${record.completedCount} of ${record.expectedCount} (${rate}%)`}
        />
      </dl>
      <div className="mt-5">
        <ProgressBar value={rate} />
      </div>
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onOpenAppraisals}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          View appraisals in this cycle
        </button>
        <button
          type="button"
          onClick={onOpenAppraisals}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Filter appraisals
        </button>
      </div>
    </ModalShell>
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

function fieldClass() {
  return "mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function CreateAppraisalModal({
  employees,
  members,
  cycles,
  onClose,
  onCreated,
}: {
  employees: ApiEmployeeListItem[];
  members: ApiPerformanceMember[];
  cycles: CycleView[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? "");
  const [cycleId, setCycleId] = useState(cycles[0]?.id ?? "");
  const [reviewerId, setReviewerId] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);

  const employee = employees.find((row) => row.id === employeeId);
  const cycle = cycles.find((row) => row.id === cycleId);
  // An employee can never review their own appraisal.
  const reviewerOptions = useMemo(
    () =>
      members.filter(
        (member) =>
          !employee?.email ||
          member.email.toLowerCase() !== employee.email.toLowerCase(),
      ),
    [members, employee],
  );
  const reviewer = reviewerOptions.find((row) => row.id === reviewerId);

  useEffect(() => {
    if (!reviewerOptions.some((row) => row.id === reviewerId)) {
      setReviewerId(reviewerOptions[0]?.id ?? "");
    }
  }, [reviewerOptions, reviewerId]);

  async function submit() {
    if (!employeeId || !cycleId || !reviewer) {
      toast.error("Missing fields", "Choose an employee, cycle, and reviewer.");
      return;
    }
    if (dueAt && dueAt < todayIso()) {
      toast.error("Invalid due date", "The due date cannot be in the past.");
      return;
    }
    if (dueAt && cycle?.dueAt && dueAt > cycle.dueAt.slice(0, 10)) {
      toast.error("Invalid due date", `It cannot be later than the cycle due date (${cycle.dueLabel}).`);
      return;
    }
    setSaving(true);
    try {
      await createAppraisal({
        employeeId,
        cycleId,
        reviewerUserId: reviewer.id,
        dueAt: dueAt || undefined,
        summary: summary.trim() || undefined,
      });
      toast.success("Appraisal created", "The review packet is now in the list.");
      await onCreated();
    } catch (error) {
      toast.error(
        "Unable to create appraisal",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="New appraisal"
      subtitle="Create a review packet for an active employee in an open cycle."
      onClose={onClose}
    >
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Employee
          <select
            className={fieldClass()}
            value={employeeId}
            onChange={(event) => setEmployeeId(event.target.value)}
          >
            {employees.length === 0 ? (
              <option value="">No active employees available</option>
            ) : null}
            {employees.map((row) => (
              <option key={row.id} value={row.id}>
                {row.firstName} {row.lastName} · {row.employeeNumber}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Cycle
          <select
            className={fieldClass()}
            value={cycleId}
            onChange={(event) => setCycleId(event.target.value)}
          >
            {cycles.length === 0 ? (
              <option value="">No open review cycles</option>
            ) : null}
            {cycles.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
          {cycle ? (
            <span className="mt-1 block text-xs font-normal text-muted">
              Appraisal type follows the cycle: {cycle.type}
              {cycle.dueAt ? ` · cycle due ${cycle.dueLabel}` : ""}
            </span>
          ) : null}
        </label>
        <label className="block text-sm font-medium text-navy">
          Reviewer
          <select
            className={fieldClass()}
            value={reviewerId}
            onChange={(event) => setReviewerId(event.target.value)}
          >
            {reviewerOptions.length === 0 ? (
              <option value="">No eligible reviewers</option>
            ) : null}
            {reviewerOptions.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
                {member.jobTitle ? ` · ${member.jobTitle}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Due date
          <input
            type="date"
            className={fieldClass()}
            value={dueAt}
            min={todayIso()}
            max={cycle?.dueAt ? cycle.dueAt.slice(0, 10) : undefined}
            onChange={(event) => setDueAt(event.target.value)}
          />
          <span className="mt-1 block text-xs font-normal text-muted">
            Leave empty to use the cycle due date.
          </span>
        </label>
        <label className="block text-sm font-medium text-navy">
          Summary
          <textarea
            className="mt-1 min-h-[80px] w-full rounded-xl border border-border px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={
            saving ||
            employees.length === 0 ||
            cycles.length === 0 ||
            !reviewer
          }
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Create appraisal
        </button>
      </div>
    </ModalShell>
  );
}

function CreateGoalModal({
  employees,
  members,
  onClose,
  onCreated,
}: {
  employees: ApiEmployeeListItem[];
  members: ApiPerformanceMember[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ownerId, setOwnerId] = useState(members[0]?.id ?? "");
  const [dueAt, setDueAt] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!employeeId || !title.trim() || !ownerId) {
      toast.error("Missing fields", "Employee, title, and owner are required.");
      return;
    }
    if (dueAt && dueAt < todayIso()) {
      toast.error("Invalid due date", "The due date cannot be in the past.");
      return;
    }
    setSaving(true);
    try {
      await createPerformanceGoal({
        employeeId,
        title: title.trim(),
        description: description.trim() || undefined,
        ownerUserId: ownerId,
        dueAt: dueAt || undefined,
      });
      toast.success("Goal created", "It now appears in the Goals tab.");
      await onCreated();
    } catch (error) {
      toast.error(
        "Unable to create goal",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="New goal" subtitle="Assign a measurable goal to an active employee." onClose={onClose}>
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Employee
          <select
            className={fieldClass()}
            value={employeeId}
            onChange={(event) => setEmployeeId(event.target.value)}
          >
            {employees.length === 0 ? (
              <option value="">No active employees available</option>
            ) : null}
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.firstName} {employee.lastName}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Title
          <input className={fieldClass()} value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="block text-sm font-medium text-navy">
          Owner
          <select
            className={fieldClass()}
            value={ownerId}
            onChange={(event) => setOwnerId(event.target.value)}
          >
            {members.length === 0 ? (
              <option value="">No eligible owners</option>
            ) : null}
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
                {member.jobTitle ? ` · ${member.jobTitle}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Due date
          <input
            type="date"
            className={fieldClass()}
            value={dueAt}
            min={todayIso()}
            onChange={(event) => setDueAt(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Description
          <textarea
            className="mt-1 min-h-[80px] w-full rounded-xl border border-border px-3 py-2 text-sm text-navy"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={saving || employees.length === 0 || members.length === 0}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Create goal
        </button>
      </div>
    </ModalShell>
  );
}

function CreateCycleModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<AppraisalType>("Annual");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [population, setPopulation] = useState("All active employees");
  const [template, setTemplate] = useState("Standard review");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim()) {
      toast.error("Missing name", "Give the cycle a name.");
      return;
    }
    if (periodStart && periodEnd && periodEnd < periodStart) {
      toast.error("Invalid period", "Period end cannot be before period start.");
      return;
    }
    if (dueAt && periodStart && dueAt < periodStart) {
      toast.error("Invalid due date", "Due date cannot be before the period starts.");
      return;
    }
    if (dueAt && dueAt < todayIso()) {
      toast.error("Invalid due date", "Due date cannot be in the past.");
      return;
    }
    setSaving(true);
    try {
      await createReviewCycle({
        name: name.trim(),
        type: toApiType(type),
        status: "active",
        periodStart: periodStart || undefined,
        periodEnd: periodEnd || undefined,
        dueAt: dueAt || undefined,
        population: population.trim() || undefined,
        template: template.trim() || undefined,
      });
      toast.success("Cycle created", "You can now attach appraisals to it.");
      await onCreated();
    } catch (error) {
      toast.error(
        "Unable to create cycle",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="New review cycle" subtitle="Define the period and who is in scope." onClose={onClose}>
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Name
          <input className={fieldClass()} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="block text-sm font-medium text-navy">
          Type
          <select className={fieldClass()} value={type} onChange={(event) => setType(event.target.value as AppraisalType)}>
            {appraisalTypeOptions.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-navy">
            Period start
            <input type="date" className={fieldClass()} value={periodStart} onChange={(event) => setPeriodStart(event.target.value)} />
          </label>
          <label className="block text-sm font-medium text-navy">
            Period end
            <input type="date" className={fieldClass()} value={periodEnd} min={periodStart || undefined} onChange={(event) => setPeriodEnd(event.target.value)} />
          </label>
        </div>
        <label className="block text-sm font-medium text-navy">
          Due date
          <input
            type="date"
            className={fieldClass()}
            value={dueAt}
            min={periodStart > todayIso() ? periodStart : todayIso()}
            onChange={(event) => setDueAt(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Population
          <input className={fieldClass()} value={population} onChange={(event) => setPopulation(event.target.value)} />
        </label>
        <label className="block text-sm font-medium text-navy">
          Template
          <input className={fieldClass()} value={template} onChange={(event) => setTemplate(event.target.value)} />
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Create cycle
        </button>
      </div>
    </ModalShell>
  );
}

function CalibrateAppraisalModal({
  record,
  members,
  onClose,
  onSaved,
}: {
  record: AppraisalView;
  members: ApiPerformanceMember[];
  onClose: () => void;
  onSaved: (updated: AppraisalView) => Promise<void>;
}) {
  const [stage, setStage] = useState<ApiAppraisalStatus>(record.stage);
  const [score, setScore] = useState(
    record.overallScore == null ? "" : String(record.overallScore),
  );
  const [recommendation, setRecommendation] = useState<AppraisalRecommendation>(
    record.recommendation,
  );
  const [summary, setSummary] = useState(record.summary);
  const [reviewerId, setReviewerId] = useState(record.reviewerUserId ?? "");
  const [saving, setSaving] = useState(false);

  // Completed appraisals are locked until HR reopens them.
  const locked = record.stage === "completed" && stage === "completed";
  const completing = stage === "completed" && record.stage !== "completed";

  async function submit() {
    const overallScore = score.trim() === "" ? null : Number(score);
    if (
      overallScore != null &&
      (Number.isNaN(overallScore) || overallScore < 0 || overallScore > 5)
    ) {
      toast.error("Invalid score", "Enter a rating between 0 and 5.");
      return;
    }
    if (completing) {
      if (overallScore == null || overallScore <= 0) {
        toast.error("Rating required", "Set an overall rating above 0 before completing.");
        return;
      }
      if (recommendation === "Pending") {
        toast.error("Recommendation required", "Choose a recommendation before completing.");
        return;
      }
    }

    const payload: Parameters<typeof updateAppraisal>[1] = {};
    if (stage !== record.stage) payload.status = stage;
    if (!locked) {
      payload.overallScore = overallScore;
      payload.recommendation = toApiRecommendation(recommendation);
      payload.summary = summary;
    }
    if (
      record.canReassign &&
      reviewerId &&
      reviewerId !== (record.reviewerUserId ?? "")
    ) {
      payload.reviewerUserId = reviewerId;
    }

    setSaving(true);
    try {
      const updated = await updateAppraisal(record.id, payload);
      toast.success("Appraisal updated", `${record.reference} has been saved.`);
      await onSaved(mapAppraisal(updated));
    } catch (error) {
      toast.error(
        "Unable to save appraisal",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const stages: ApiAppraisalStatus[] =
    record.allowedStatuses.length > 0 ? record.allowedStatuses : [record.stage];

  return (
    <ModalShell
      title={`Review ${record.reference}`}
      subtitle={record.employeeName}
      onClose={onClose}
    >
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Stage
          <select
            className={fieldClass()}
            value={stage}
            onChange={(event) => setStage(event.target.value as ApiAppraisalStatus)}
          >
            {stages.map((option) => (
              <option key={option} value={option}>
                {appraisalStatusLabel(option)}
              </option>
            ))}
          </select>
          {locked ? (
            <span className="mt-1 block text-xs font-normal text-muted">
              This appraisal is completed and locked. Choose HR calibration to reopen it.
            </span>
          ) : null}
        </label>
        {record.canReassign ? (
          <label className="block text-sm font-medium text-navy">
            Reviewer
            <select
              className={fieldClass()}
              value={reviewerId}
              disabled={locked}
              onChange={(event) => setReviewerId(event.target.value)}
            >
              {!record.reviewerUserId ? (
                <option value="">{record.reviewer} (unlinked)</option>
              ) : null}
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="block text-sm font-medium text-navy">
          Overall rating (0–5)
          <input
            type="number"
            min={0}
            max={5}
            step={0.1}
            className={fieldClass()}
            value={score}
            disabled={locked}
            onChange={(event) => setScore(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Recommendation
          <select
            className={fieldClass()}
            value={recommendation}
            disabled={locked}
            onChange={(event) =>
              setRecommendation(event.target.value as AppraisalRecommendation)
            }
          >
            {(
              [
                "Confirm in role",
                "Promote",
                "Development plan",
                "PIP",
                "End deployment",
                "Pending",
              ] as AppraisalRecommendation[]
            ).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-navy">
          Summary
          <textarea
            className="mt-1 min-h-[80px] w-full rounded-xl border border-border px-3 py-2 text-sm text-navy"
            value={summary}
            disabled={locked}
            onChange={(event) => setSummary(event.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={saving || (locked && stage === record.stage)}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {completing ? "Save & complete" : "Save"}
        </button>
      </div>
    </ModalShell>
  );
}

function UpdateGoalProgressModal({
  record,
  onClose,
  onSaved,
}: {
  record: GoalView;
  onClose: () => void;
  onSaved: (updated: GoalView) => Promise<void>;
}) {
  const [progress, setProgress] = useState(String(record.progress));
  const [status, setStatus] = useState<GoalStatus>(record.status);
  const [saving, setSaving] = useState(false);

  async function submit() {
    const value = Number(progress);
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      toast.error("Invalid progress", "Enter a whole number from 0 to 100.");
      return;
    }
    const payload: Parameters<typeof updatePerformanceGoal>[1] = { progress: value };
    // Only send the status when it was changed on purpose; the server keeps
    // progress and status consistent otherwise.
    if (status !== record.status) payload.status = toApiGoalStatus(status);
    setSaving(true);
    try {
      const updated = await updatePerformanceGoal(record.id, payload);
      toast.success("Goal updated", record.title);
      await onSaved(mapGoal(updated));
    } catch (error) {
      toast.error(
        "Unable to update goal",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Update progress" subtitle={record.title} onClose={onClose}>
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Progress (%)
          <input
            type="number"
            min={0}
            max={100}
            step={1}
            className={fieldClass()}
            value={progress}
            onChange={(event) => setProgress(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Status
          <select
            className={fieldClass()}
            value={status}
            onChange={(event) => setStatus(event.target.value as GoalStatus)}
          >
            {goalStatusOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted">
            100% completes the goal; a completed goal is always 100%.
          </span>
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Save progress
        </button>
      </div>
    </ModalShell>
  );
}
