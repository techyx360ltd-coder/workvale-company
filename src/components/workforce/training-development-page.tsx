"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import { StatCard } from "@/components/ui/stat-card";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  courseDeliveryOptions,
  courseTypeOptions,
  demoTrainingCourses,
  demoTrainingEnrolments,
  demoTrainingSessions,
  loadCreatedCourses,
  enrolmentStatusOptions,
  sessionStatusOptions,
  trainingTabs,
  type CourseDelivery,
  type CourseType,
  type EnrolmentStatus,
  type SessionStatus,
  type TrainingCourse,
  type TrainingEnrolment,
  type TrainingSession,
  type TrainingTab,
} from "@/lib/demo-training";
import { toast } from "@/lib/toast";

const enrolmentStatusTone: Record<EnrolmentStatus, PillTone> = {
  Assigned: "muted",
  "In progress": "accent",
  Completed: "success",
  Overdue: "danger",
  Failed: "warning",
};

const sessionStatusTone: Record<SessionStatus, PillTone> = {
  Upcoming: "accent",
  "In progress": "warning",
  Completed: "success",
  Cancelled: "muted",
};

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

export function TrainingDevelopmentPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<TrainingTab>("enrolments");
  const [search, setSearch] = useState("");
  const [enrolmentStatus, setEnrolmentStatus] = useState<
    EnrolmentStatus | "all"
  >("all");
  const [courseType, setCourseType] = useState<CourseType | "all">("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [delivery, setDelivery] = useState<CourseDelivery | "all">("all");
  const [sessionStatus, setSessionStatus] = useState<SessionStatus | "all">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailEnrolment, setDetailEnrolment] =
    useState<TrainingEnrolment | null>(null);
  const [detailCourse, setDetailCourse] = useState<TrainingCourse | null>(null);
  const [detailSession, setDetailSession] = useState<TrainingSession | null>(
    null,
  );
  const [createdCourses, setCreatedCourses] = useState<TrainingCourse[]>([]);

  useEffect(() => {
    setCreatedCourses(loadCreatedCourses());
  }, []);

  const catalogue = useMemo(
    () => [...createdCourses, ...demoTrainingCourses],
    [createdCourses],
  );

  const clients = useMemo(() => {
    const names = [
      ...demoTrainingEnrolments.map((row) => row.clientCompany),
      ...demoTrainingSessions.map((row) => row.clientCompany),
    ].filter((value): value is string => Boolean(value));
    return Array.from(new Set(names)).sort();
  }, []);

  const filteredEnrolments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demoTrainingEnrolments.filter((row) => {
      if (enrolmentStatus !== "all" && row.status !== enrolmentStatus) {
        return false;
      }
      if (courseType !== "all" && row.courseType !== courseType) return false;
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
        row.courseTitle.toLowerCase().includes(q)
      );
    });
  }, [search, enrolmentStatus, courseType, clientCompany]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogue.filter((row) => {
      if (courseType !== "all" && row.type !== courseType) return false;
      if (delivery !== "all" && row.delivery !== delivery) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.code.toLowerCase().includes(q) ||
        row.provider.toLowerCase().includes(q)
      );
    });
  }, [catalogue, search, courseType, delivery]);

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demoTrainingSessions.filter((row) => {
      if (sessionStatus !== "all" && row.status !== sessionStatus) return false;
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
        row.title.toLowerCase().includes(q) ||
        row.courseTitle.toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q) ||
        row.facilitator.toLowerCase().includes(q)
      );
    });
  }, [search, sessionStatus, clientCompany]);

  const stats = useMemo(() => {
    const inProgress = demoTrainingEnrolments.filter((row) =>
      ["Assigned", "In progress"].includes(row.status),
    ).length;
    const overdue = demoTrainingEnrolments.filter(
      (row) => row.status === "Overdue",
    ).length;
    const completed = demoTrainingEnrolments.filter(
      (row) => row.status === "Completed",
    ).length;
    const upcoming = demoTrainingSessions.filter(
      (row) => row.status === "Upcoming",
    ).length;
    return { inProgress, overdue, completed, upcoming };
  }, []);

  const totalItems =
    tab === "enrolments"
      ? filteredEnrolments.length
      : tab === "catalogue"
        ? filteredCourses.length
        : filteredSessions.length;

  const pagedEnrolments = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredEnrolments.slice(start, start + pageSize);
  }, [filteredEnrolments, page, pageSize]);

  const pagedCourses = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCourses.slice(start, start + pageSize);
  }, [filteredCourses, page, pageSize]);

  const pagedSessions = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredSessions.slice(start, start + pageSize);
  }, [filteredSessions, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [
    tab,
    search,
    enrolmentStatus,
    courseType,
    clientCompany,
    delivery,
    sessionStatus,
    pageSize,
  ]);

  function notifyStub(title: string, description: string) {
    toast.info(title, description);
  }

  function exportCsv() {
    let header: string[] = [];
    let lines: string[] = [];
    if (tab === "enrolments") {
      header = [
        "Reference",
        "Employee",
        "Number",
        "Course",
        "Type",
        "Status",
        "Progress",
        "Due",
      ];
      lines = filteredEnrolments.map((row) =>
        [
          row.reference,
          row.employeeName,
          row.employeeNumber,
          row.courseTitle,
          row.courseType,
          row.status,
          String(row.progress),
          row.dueLabel,
        ]
          .map(csvCell)
          .join(","),
      );
    } else if (tab === "catalogue") {
      header = [
        "Code",
        "Title",
        "Type",
        "Delivery",
        "Hours",
        "Mandatory",
        "Status",
      ];
      lines = filteredCourses.map((row) =>
        [
          row.code,
          row.title,
          row.type,
          row.delivery,
          String(row.durationHours),
          row.mandatory ? "Yes" : "No",
          row.status,
        ]
          .map(csvCell)
          .join(","),
      );
    } else {
      header = [
        "Session",
        "Course",
        "Date",
        "Location",
        "Facilitator",
        "Booked",
        "Status",
      ];
      lines = filteredSessions.map((row) =>
        [
          row.title,
          row.courseTitle,
          row.dateLabel,
          row.location,
          row.facilitator,
          `${row.booked}/${row.capacity}`,
          row.status,
        ]
          .map(csvCell)
          .join(","),
      );
    }
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `training-${tab}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export ready", "Your CSV download has started.");
  }

  function enrolmentActions(row: TrainingEnrolment): RowActionItem[] {
    return [
      { label: "View details", onClick: () => setDetailEnrolment(row) },
      {
        label: "View employee",
        onClick: () =>
          router.push(
            `/employees?employee=${encodeURIComponent(row.employeeNumber)}`,
          ),
      },
      {
        label: "Remind learner",
        onClick: () =>
          toast.success(
            "Reminder noted",
            `${row.employeeName} will be followed up from Messages.`,
          ),
      },
      {
        label: "Open in Messages",
        separatorBefore: true,
        onClick: () => router.push("/messages"),
      },
    ];
  }

  function courseActions(row: TrainingCourse): RowActionItem[] {
    return [
      { label: "View details", onClick: () => setDetailCourse(row) },
      {
        label: "Assign learners",
        onClick: () =>
          notifyStub(
            "Assign training",
            `Assigning ${row.title} will open here when the API is connected.`,
          ),
      },
      {
        label: "View enrolments",
        onClick: () => {
          setTab("enrolments");
          setSearch(row.title);
        },
      },
    ];
  }

  function sessionActions(row: TrainingSession): RowActionItem[] {
    return [
      { label: "View details", onClick: () => setDetailSession(row) },
      {
        label: "View course",
        onClick: () => {
          const course = catalogue.find((item) => item.id === row.courseId);
          if (course) setDetailCourse(course);
        },
      },
      {
        label: "Mark attendance",
        onClick: () =>
          notifyStub(
            "Session attendance",
            "Signing learners in will save when the API is connected.",
          ),
      },
    ];
  }

  return (
    <>
      <Topbar
        breadcrumb="Workforce Operations / Training & Development"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Training & Development
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Mandatory compliance, client inductions, and skills programmes
              for internal and deployed teams.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-2 overflow-x-auto">
            <Link
              href="/training/new"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              New course
            </Link>
            <button
              type="button"
              onClick={() =>
                notifyStub(
                  "Assign training",
                  "Bulk assignment to employees or a client site will open here next.",
                )
              }
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Assign training
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Export
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="In progress"
            value={String(stats.inProgress)}
            hint="Assigned or underway"
            tone="warning"
          />
          <StatCard
            label="Overdue"
            value={String(stats.overdue)}
            hint="Past due date"
            tone="danger"
          />
          <StatCard
            label="Completed"
            value={String(stats.completed)}
            hint="This demo set"
            tone="success"
          />
          <StatCard
            label="Upcoming sessions"
            value={String(stats.upcoming)}
            hint="Classroom or on-site"
            tone="muted"
          />
        </div>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-5">
            {trainingTabs.map((item) => (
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
                  tab === "catalogue"
                    ? "Search course, code, or provider"
                    : tab === "sessions"
                      ? "Search session, location, or facilitator"
                      : "Search employee, course, or reference"
                }
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {tab === "enrolments" ? (
                <>
                  <CustomSelect
                    label="Status"
                    value={enrolmentStatus}
                    onChange={(value) =>
                      setEnrolmentStatus(value as EnrolmentStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      ...enrolmentStatusOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Type"
                    value={courseType}
                    onChange={(value) =>
                      setCourseType(value as CourseType | "all")
                    }
                    options={[
                      { value: "all", label: "All types" },
                      ...courseTypeOptions.map((option) => ({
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
                </>
              ) : null}
              {tab === "catalogue" ? (
                <>
                  <CustomSelect
                    label="Type"
                    value={courseType}
                    onChange={(value) =>
                      setCourseType(value as CourseType | "all")
                    }
                    options={[
                      { value: "all", label: "All types" },
                      ...courseTypeOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                  <CustomSelect
                    label="Delivery"
                    value={delivery}
                    onChange={(value) =>
                      setDelivery(value as CourseDelivery | "all")
                    }
                    options={[
                      { value: "all", label: "All delivery" },
                      ...courseDeliveryOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                </>
              ) : null}
              {tab === "sessions" ? (
                <>
                  <CustomSelect
                    label="Status"
                    value={sessionStatus}
                    onChange={(value) =>
                      setSessionStatus(value as SessionStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      ...sessionStatusOptions.map((option) => ({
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
                </>
              ) : null}
            </div>
          </div>

          {tab === "enrolments" ? (
            <EnrolmentTable
              rows={pagedEnrolments}
              empty={filteredEnrolments.length === 0}
              actions={enrolmentActions}
            />
          ) : null}
          {tab === "catalogue" ? (
            <CourseTable
              rows={pagedCourses}
              empty={filteredCourses.length === 0}
              actions={courseActions}
            />
          ) : null}
          {tab === "sessions" ? (
            <SessionTable
              rows={pagedSessions}
              empty={filteredSessions.length === 0}
              actions={sessionActions}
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
                tab === "enrolments"
                  ? "enrolments"
                  : tab === "catalogue"
                    ? "courses"
                    : "sessions"
              }
            />
          ) : null}
        </section>
      </div>

      {detailEnrolment ? (
        <EnrolmentDetailModal
          record={detailEnrolment}
          onClose={() => setDetailEnrolment(null)}
          onStub={notifyStub}
        />
      ) : null}
      {detailCourse ? (
        <CourseDetailModal
          record={detailCourse}
          onClose={() => setDetailCourse(null)}
          onAssign={() =>
            notifyStub(
              "Assign training",
              `Assigning ${detailCourse.title} will open here when the API is connected.`,
            )
          }
        />
      ) : null}
      {detailSession ? (
        <SessionDetailModal
          record={detailSession}
          onClose={() => setDetailSession(null)}
          onStub={notifyStub}
        />
      ) : null}
    </>
  );
}

function csvCell(value: string) {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function EmptyList({ message }: { message: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm text-muted">{message}</p>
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

function EnrolmentTable({
  rows,
  empty,
  actions,
}: {
  rows: TrainingEnrolment[];
  empty: boolean;
  actions: (row: TrainingEnrolment) => RowActionItem[];
}) {
  if (empty) {
    return <EmptyList message="No enrolments match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <DataTable
        stickyHeader
        caption="Training enrolments"
        rows={rows}
        rowKey={(row) => row.id}
        tableClassName="min-w-[960px] whitespace-nowrap"
        rowClassName="transition hover:bg-surface"
        columns={[
          {
            id: "employee",
            header: "Employee",
            cell: (row) => (
              <div className="flex items-center gap-3">
                <Avatar initials={row.initials} accent={row.accent} />
                <div>
                  <p className="font-semibold text-navy">{row.employeeName}</p>
                  <p className="text-xs text-muted">
                    {row.clientCompany ?? "Internal"} · {row.jobTitle}
                  </p>
                </div>
              </div>
            ),
          },
          {
            id: "reference",
            header: "Reference",
            className: "font-medium text-navy",
            cell: (row) => row.reference,
          },
          {
            id: "course",
            header: "Course",
            className: "max-w-[220px] truncate text-navy",
            cell: (row) => row.courseTitle,
          },
          {
            id: "type",
            header: "Type",
            className: "text-muted",
            cell: (row) => row.courseType,
          },
          {
            id: "progress",
            header: "Progress",
            cell: (row) => <ProgressBar value={row.progress} />,
          },
          {
            id: "due",
            header: "Due",
            className: "text-muted",
            cell: (row) => row.dueLabel,
          },
          {
            id: "status",
            header: "Status",
            cell: (row) => (
              <Pill tone={enrolmentStatusTone[row.status]}>{row.status}</Pill>
            ),
          },
          {
            id: "actions",
            header: "Actions",
            className: "text-right",
            headerClassName: "text-right",
            cell: (row) => (
              <RowActionsMenu
                aria-label={`Actions for ${row.reference}`}
                widthClassName="w-52"
                items={actions(row)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

function CourseTable({
  rows,
  empty,
  actions,
}: {
  rows: TrainingCourse[];
  empty: boolean;
  actions: (row: TrainingCourse) => RowActionItem[];
}) {
  if (empty) {
    return <EmptyList message="No courses match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <DataTable
        stickyHeader
        caption="Training courses"
        rows={rows}
        rowKey={(row) => row.id}
        tableClassName="min-w-[880px] whitespace-nowrap"
        rowClassName="transition hover:bg-surface"
        columns={[
          {
            id: "course",
            header: "Course",
            cell: (row) => (
              <>
                <p className="font-semibold text-navy">{row.title}</p>
                <p className="text-xs text-muted">
                  {row.code} · {row.provider}
                </p>
              </>
            ),
          },
          {
            id: "type",
            header: "Type",
            className: "text-navy",
            cell: (row) => row.type,
          },
          {
            id: "delivery",
            header: "Delivery",
            className: "text-muted",
            cell: (row) => row.delivery,
          },
          {
            id: "duration",
            header: "Duration",
            className: "text-muted",
            cell: (row) => `${row.durationHours}h`,
          },
          {
            id: "mandatory",
            header: "Mandatory",
            className: "text-navy",
            cell: (row) => (row.mandatory ? "Yes" : "Optional"),
          },
          {
            id: "completion",
            header: "Completion",
            className: "font-semibold text-navy",
            cell: (row) => `${row.completedCount}/${row.enrolledCount}`,
          },
          {
            id: "status",
            header: "Status",
            className: "text-muted",
            cell: (row) => row.status,
          },
          {
            id: "actions",
            header: "Actions",
            className: "text-right",
            headerClassName: "text-right",
            cell: (row) => (
              <RowActionsMenu
                aria-label={`Actions for ${row.code}`}
                widthClassName="w-52"
                items={actions(row)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

function SessionTable({
  rows,
  empty,
  actions,
}: {
  rows: TrainingSession[];
  empty: boolean;
  actions: (row: TrainingSession) => RowActionItem[];
}) {
  if (empty) {
    return <EmptyList message="No sessions match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <DataTable
        stickyHeader
        caption="Training sessions"
        rows={rows}
        rowKey={(row) => row.id}
        tableClassName="min-w-[920px] whitespace-nowrap"
        rowClassName="transition hover:bg-surface"
        columns={[
          {
            id: "session",
            header: "Session",
            cell: (row) => (
              <>
                <p className="font-semibold text-navy">{row.title}</p>
                <p className="text-xs text-muted">{row.courseTitle}</p>
              </>
            ),
          },
          {
            id: "date",
            header: "Date",
            cell: (row) => (
              <>
                <p className="text-navy">{row.dateLabel}</p>
                <p className="text-xs text-muted">{row.timeLabel}</p>
              </>
            ),
          },
          {
            id: "location",
            header: "Location",
            cell: (row) => (
              <>
                <p className="text-navy">{row.location}</p>
                <p className="text-xs text-muted">
                  {row.clientCompany ?? "Internal"}
                </p>
              </>
            ),
          },
          {
            id: "facilitator",
            header: "Facilitator",
            className: "text-muted",
            cell: (row) => row.facilitator,
          },
          {
            id: "seats",
            header: "Seats",
            className: "font-semibold text-navy",
            cell: (row) => `${row.booked}/${row.capacity}`,
          },
          {
            id: "status",
            header: "Status",
            cell: (row) => (
              <Pill tone={sessionStatusTone[row.status]}>{row.status}</Pill>
            ),
          },
          {
            id: "actions",
            header: "Actions",
            className: "text-right",
            headerClassName: "text-right",
            cell: (row) => (
              <RowActionsMenu
                aria-label={`Actions for ${row.title}`}
                widthClassName="w-52"
                items={actions(row)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

function EnrolmentDetailModal({
  record,
  onClose,
  onStub,
}: {
  record: TrainingEnrolment;
  onClose: () => void;
  onStub: (title: string, description: string) => void;
}) {
  return (
    <Modal
      size="lg"
      title={record.reference}
      description={`${record.courseTitle} · ${record.courseType}`}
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

      <div className="mt-4">
        <Pill tone={enrolmentStatusTone[record.status]}>{record.status}</Pill>
      </div>
      <div className="mt-5">
        <ProgressBar value={record.progress} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Assigned" value={record.assignedLabel} />
        <DetailTile label="Due" value={record.dueLabel} />
        <DetailTile label="Completed" value={record.completedLabel ?? "—"} />
        <DetailTile
          label="Score"
          value={record.score != null ? `${record.score}%` : "—"}
        />
        <DetailTile label="Certificate" value={record.certificate ?? "—"} />
        <DetailTile label="Notes" value={record.notes} multiline />
      </dl>

      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={() =>
            onStub(
              "Record completion",
              "Marks, certificates, and attendance will save when the API is connected.",
            )
          }
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Record completion
        </button>
        <button
          type="button"
          onClick={() =>
            toast.success(
              "Reminder noted",
              `${record.employeeName} will be followed up from Messages.`,
            )
          }
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Remind learner
        </button>
      </div>
    </Modal>
  );
}

function CourseDetailModal({
  record,
  onClose,
  onAssign,
}: {
  record: TrainingCourse;
  onClose: () => void;
  onAssign: () => void;
}) {
  return (
    <Modal
      size="lg"
      title={record.title}
      description={`${record.code} · ${record.provider}`}
      onClose={onClose}
    >
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Type" value={record.type} />
        <DetailTile label="Delivery" value={record.delivery} />
        <DetailTile label="Duration" value={`${record.durationHours} hours`} />
        <DetailTile
          label="Mandatory"
          value={record.mandatory ? "Yes" : "Optional"}
        />
        <DetailTile label="Status" value={record.status} />
        <DetailTile
          label="Completion"
          value={`${record.completedCount} of ${record.enrolledCount}`}
        />
        <DetailTile label="Description" value={record.description} multiline />
      </dl>
      <button
        type="button"
        onClick={onAssign}
        className="mt-6 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        Assign learners
      </button>
    </Modal>
  );
}

function SessionDetailModal({
  record,
  onClose,
  onStub,
}: {
  record: TrainingSession;
  onClose: () => void;
  onStub: (title: string, description: string) => void;
}) {
  return (
    <Modal
      size="lg"
      title={record.title}
      description={`${record.courseTitle} · ${record.dateLabel}`}
      onClose={onClose}
    >
      <Pill tone={sessionStatusTone[record.status]}>{record.status}</Pill>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <DetailTile label="Time" value={record.timeLabel} />
        <DetailTile label="Location" value={record.location} />
        <DetailTile
          label="Client / scope"
          value={record.clientCompany ?? "Internal"}
        />
        <DetailTile label="Facilitator" value={record.facilitator} />
        <DetailTile
          label="Seats"
          value={`${record.booked} booked of ${record.capacity}`}
        />
        <DetailTile label="Notes" value={record.notes} multiline />
      </dl>
      <button
        type="button"
        onClick={() =>
          onStub(
            "Session attendance",
            "Signing learners in will save when the API is connected.",
          )
        }
        className="mt-6 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        Mark attendance
      </button>
    </Modal>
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
