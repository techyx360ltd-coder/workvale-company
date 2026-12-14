"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  getDailyAttendance,
  getMissingAttendance,
  getMonthlyAttendance,
  upsertAttendanceRecord,
} from "@/lib/api";
import {
  mapApiAttendanceRecord,
  mapApiMissingAttendance,
  mapApiMonthlyAttendance,
  toApiAttendanceStatus,
} from "@/lib/attendance-api";
import {
  attendanceRegisterTabs,
  attendanceStatusOptions,
  type AttendanceRecord,
  type AttendanceRegisterTab,
  type AttendanceStatus,
  type MissingAttendanceAlert,
  type MonthlyAttendanceSummary,
} from "@/lib/demo-attendance";
import { toast } from "@/lib/toast";

function StatusPill({ status }: { status: AttendanceStatus }) {
  const styles: Record<AttendanceStatus, string> = {
    Present: "bg-primary-soft text-primary",
    Absent: "bg-[#fdecee] text-danger",
    Late: "bg-[#fff4e5] text-warning",
    "On leave": "bg-[#eef2ff] text-[#2857FF]",
    "Day off": "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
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

function todayIso() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function AttendanceTimePage() {
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<AttendanceRegisterTab>("daily");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [monthly, setMonthly] = useState<MonthlyAttendanceSummary[]>([]);
  const [missing, setMissing] = useState<MissingAttendanceAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateIso, setDateIso] = useState(todayIso);
  const [status, setStatus] = useState<AttendanceStatus | "all">("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [location, setLocation] = useState("all");
  const [selectedDailyId, setSelectedDailyId] = useState<string | null>(null);
  const [selectedMonthlyId, setSelectedMonthlyId] = useState<string | null>(
    null,
  );
  const [selectedMissingId, setSelectedMissingId] = useState<string | null>(
    null,
  );
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(
    null,
  );
  const [savingEdit, setSavingEdit] = useState(false);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    const now = new Date();
    try {
      const [dailyRes, monthlyRes, missingRes] = await Promise.all([
        getDailyAttendance({ date: dateIso }),
        getMonthlyAttendance({
          year: now.getFullYear(),
          month: now.getMonth() + 1,
        }),
        getMissingAttendance({ date: dateIso }),
      ]);
      setRecords(dailyRes.items.map(mapApiAttendanceRecord));
      setMonthly(monthlyRes.items.map(mapApiMonthlyAttendance));
      setMissing(missingRes.items.map(mapApiMissingAttendance));
    } catch (error) {
      toast.error(
        "Unable to load attendance",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [dateIso]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  const clients = useMemo(() => {
    const names = [
      ...records.map((row) => row.clientCompany),
      ...monthly.map((row) => row.clientCompany),
      ...missing.map((row) => row.clientCompany),
    ].filter((value): value is string => Boolean(value));
    return Array.from(new Set(names)).sort();
  }, [records, monthly, missing]);

  const locations = useMemo(() => {
    const names = [
      ...records.map((row) => row.workLocation),
      ...monthly.map((row) => row.workLocation),
      ...missing.map((row) => row.location),
    ];
    return Array.from(new Set(names)).sort();
  }, [records, monthly, missing]);

  const dailyForDate = useMemo(
    () => records.filter((row) => row.dateIso === dateIso),
    [records, dateIso],
  );

  const stats = useMemo(() => {
    const present = dailyForDate.filter((row) => row.status === "Present").length;
    const absent = dailyForDate.filter((row) => row.status === "Absent").length;
    const late = dailyForDate.filter((row) => row.status === "Late").length;
    const overtimeHours = dailyForDate.reduce(
      (sum, row) => sum + row.overtimeHours,
      0,
    );
    const missingCount = missing.reduce((sum, row) => sum + row.missingCount, 0);
    return {
      present,
      absent,
      late,
      overtimeHours: Number(overtimeHours.toFixed(1)),
      missingCount,
      submittedToday: dailyForDate.length,
    };
  }, [dailyForDate, missing]);

  const filteredDaily = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dailyForDate.filter((row) => {
      if (status !== "all" && row.status !== status) return false;
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== clientCompany
        ) {
          return false;
        }
      }
      if (location !== "all" && row.workLocation !== location) return false;
      if (!q) return true;
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.employeeNumber.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        row.jobTitle.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [dailyForDate, search, status, clientCompany, location]);

  const filteredMonthly = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthly.filter((row) => {
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== clientCompany
        ) {
          return false;
        }
      }
      if (location !== "all" && row.workLocation !== location) return false;
      if (!q) return true;
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.employeeNumber.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [monthly, search, clientCompany, location]);

  const filteredMissing = useMemo(() => {
    const q = search.trim().toLowerCase();
    return missing.filter((row) => {
      if (clientCompany !== "all") {
        if (clientCompany === "internal" && row.clientCompany) return false;
        if (
          clientCompany !== "internal" &&
          row.clientCompany !== clientCompany
        ) {
          return false;
        }
      }
      if (location !== "all" && row.location !== location) return false;
      if (!q) return true;
      return (
        row.location.toLowerCase().includes(q) ||
        row.supervisor.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false) ||
        row.dateLabel.toLowerCase().includes(q)
      );
    });
  }, [missing, search, clientCompany, location]);

  useEffect(() => {
    if (tab === "daily") {
      setSelectedDailyId((prev) =>
        filteredDaily.some((row) => row.id === prev)
          ? prev
          : (filteredDaily[0]?.id ?? null),
      );
    }
    if (tab === "monthly") {
      setSelectedMonthlyId((prev) =>
        filteredMonthly.some((row) => row.id === prev)
          ? prev
          : (filteredMonthly[0]?.id ?? null),
      );
    }
    if (tab === "missing") {
      setSelectedMissingId((prev) =>
        filteredMissing.some((row) => row.id === prev)
          ? prev
          : (filteredMissing[0]?.id ?? null),
      );
    }
  }, [tab, filteredDaily, filteredMonthly, filteredMissing]);

  const selectedDaily =
    filteredDaily.find((row) => row.id === selectedDailyId) ?? null;
  const selectedMonthly =
    filteredMonthly.find((row) => row.id === selectedMonthlyId) ?? null;
  const selectedMissing =
    filteredMissing.find((row) => row.id === selectedMissingId) ?? null;

  function notifyStub(title: string, description: string) {
    toast.info(title, description);
  }

  async function saveAttendanceEdit(next: {
    status: AttendanceStatus;
    clockIn: string;
    clockOut: string;
    overtimeHours: number;
    notes: string;
  }) {
    if (!editingRecord) return;
    setSavingEdit(true);
    try {
      const saved = await upsertAttendanceRecord({
        employeeId: editingRecord.employeeId,
        date: editingRecord.dateIso,
        status: toApiAttendanceStatus(next.status),
        clockIn: next.clockIn.trim() || null,
        clockOut: next.clockOut.trim() || null,
        overtimeHours: next.overtimeHours,
        notes: next.notes.trim() || null,
        source: "manual",
      });
      const mapped = mapApiAttendanceRecord(saved);
      setRecords((prev) => {
        const exists = prev.some((row) => row.id === mapped.id);
        return exists
          ? prev.map((row) => (row.id === mapped.id ? mapped : row))
          : [...prev, mapped];
      });
      setSelectedDailyId(mapped.id);
      setEditingRecord(null);
      toast.success("Attendance updated", `${mapped.employeeName} · ${mapped.status}`);
      void loadAttendance();
    } catch (error) {
      toast.error(
        "Unable to save attendance",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Workforce Operations / Attendance & Time"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Attendance & Time
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Daily registers, overtime, and missing submissions for internal
              teams and client sites.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/company-settings?section=attendance-settings"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Settings
            </Link>
            <button
              type="button"
              onClick={() =>
                notifyStub(
                  "Export started",
                  "Attendance export will download when the API is connected.",
                )
              }
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Export
            </button>
            <button
              type="button"
              onClick={() =>
                notifyStub(
                  "Submit attendance",
                  "Daily submission wizard will open here next.",
                )
              }
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Submit attendance
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Present"
            value={String(stats.present)}
            hint={`${stats.submittedToday} submitted`}
            tone="success"
          />
          <StatCard
            label="Absent / late"
            value={String(stats.absent + stats.late)}
            hint={`${stats.absent} absent · ${stats.late} late`}
            tone="warning"
          />
          <StatCard
            label="Overtime"
            value={`${stats.overtimeHours}h`}
            hint="Selected day"
            tone="muted"
          />
          <StatCard
            label="Missing"
            value={String(stats.missingCount)}
            hint="Awaiting registers"
            tone="danger"
          />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
          <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3 sm:px-5">
              {attendanceRegisterTabs.map((item) => (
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
                    tab === "missing"
                      ? "Search location or supervisor"
                      : "Search employee or client"
                  }
                  className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                {tab === "daily" ? (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-muted">
                      Date
                    </span>
                    <input
                      type="date"
                      value={dateIso}
                      onChange={(event) => setDateIso(event.target.value)}
                      className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                    />
                  </label>
                ) : null}
                {tab === "daily" ? (
                  <CustomSelect
                    label="Status"
                    value={status}
                    onChange={(value) =>
                      setStatus(value as AttendanceStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      ...attendanceStatusOptions.map((option) => ({
                        value: option,
                        label: option,
                      })),
                    ]}
                  />
                ) : null}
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
                <CustomSelect
                  label="Location"
                  value={location}
                  onChange={setLocation}
                  options={[
                    { value: "all", label: "All locations" },
                    ...locations.map((name) => ({ value: name, label: name })),
                  ]}
                />
              </div>
            </div>

            {loading ? (
              <EmptyList message="Loading attendance…" />
            ) : tab === "daily" ? (
              <DailyList
                rows={filteredDaily}
                selectedId={selectedDailyId}
                onSelect={setSelectedDailyId}
              />
            ) : null}
            {!loading && tab === "monthly" ? (
              <MonthlyList
                rows={filteredMonthly}
                selectedId={selectedMonthlyId}
                onSelect={setSelectedMonthlyId}
              />
            ) : null}
            {!loading && tab === "missing" ? (
              <MissingList
                rows={filteredMissing}
                selectedId={selectedMissingId}
                onSelect={setSelectedMissingId}
              />
            ) : null}
          </section>

          <aside className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            {tab === "daily" ? (
              <DailyDetail
                record={selectedDaily}
                onStub={notifyStub}
                onEdit={() => setEditingRecord(selectedDaily)}
              />
            ) : null}
            {tab === "monthly" ? (
              <MonthlyDetail
                record={selectedMonthly}
                onStub={notifyStub}
              />
            ) : null}
            {tab === "missing" ? (
              <MissingDetail
                record={selectedMissing}
                onStub={notifyStub}
              />
            ) : null}
          </aside>
        </div>
      </div>
      {editingRecord ? (
        <EditAttendanceModal
          record={editingRecord}
          saving={savingEdit}
          onClose={() => setEditingRecord(null)}
          onSave={saveAttendanceEdit}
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

function DailyList({
  rows,
  selectedId,
  onSelect,
}: {
  rows: AttendanceRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (rows.length === 0) {
    return <EmptyList message="No attendance records match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[720px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Employee</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 font-medium">Assignment</th>
            <th className="px-5 py-3 font-medium">Clock in</th>
            <th className="px-5 py-3 font-medium">Clock out</th>
            <th className="px-5 py-3 font-medium">OT</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = row.id === selectedId;
            return (
              <tr
                key={row.id}
                onClick={() => onSelect(row.id)}
                className={`cursor-pointer border-t border-border transition ${
                  selected ? "bg-primary-soft/40" : "hover:bg-surface"
                }`}
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar initials={row.initials} accent={row.accent} />
                    <div>
                      <p className="font-semibold text-navy">
                        {row.employeeName}
                      </p>
                      <p className="text-xs text-muted">{row.employeeNumber}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <StatusPill status={row.status} />
                </td>
                <td className="px-5 py-3.5">
                  <p className="text-navy">
                    {row.clientCompany ?? "Internal"}
                  </p>
                  <p className="text-xs text-muted">{row.workLocation}</p>
                </td>
                <td className="px-5 py-3.5 text-muted">
                  {row.clockIn ?? "—"}
                </td>
                <td className="px-5 py-3.5 text-muted">
                  {row.clockOut ?? "—"}
                </td>
                <td className="px-5 py-3.5 font-semibold text-navy">
                  {row.overtimeHours > 0
                    ? `${row.overtimeHours.toFixed(1)}h`
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MonthlyList({
  rows,
  selectedId,
  onSelect,
}: {
  rows: MonthlyAttendanceSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (rows.length === 0) {
    return <EmptyList message="No monthly summaries match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[720px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Employee</th>
            <th className="px-5 py-3 font-medium">Assignment</th>
            <th className="px-5 py-3 font-medium">Present</th>
            <th className="px-5 py-3 font-medium">Absent</th>
            <th className="px-5 py-3 font-medium">Late</th>
            <th className="px-5 py-3 font-medium">OT</th>
            <th className="px-5 py-3 font-medium">Rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = row.id === selectedId;
            return (
              <tr
                key={row.id}
                onClick={() => onSelect(row.id)}
                className={`cursor-pointer border-t border-border transition ${
                  selected ? "bg-primary-soft/40" : "hover:bg-surface"
                }`}
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar initials={row.initials} accent={row.accent} />
                    <div>
                      <p className="font-semibold text-navy">
                        {row.employeeName}
                      </p>
                      <p className="text-xs text-muted">{row.employeeNumber}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <p className="text-navy">
                    {row.clientCompany ?? "Internal"}
                  </p>
                  <p className="text-xs text-muted">{row.workLocation}</p>
                </td>
                <td className="px-5 py-3.5 text-navy">
                  {row.presentDays}/{row.expectedDays}
                </td>
                <td className="px-5 py-3.5 text-muted">{row.absentDays}</td>
                <td className="px-5 py-3.5 text-muted">{row.lateDays}</td>
                <td className="px-5 py-3.5 font-semibold text-navy">
                  {row.overtimeHours.toFixed(1)}h
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      row.attendanceRate >= 95
                        ? "bg-primary-soft text-primary"
                        : row.attendanceRate >= 85
                          ? "bg-[#fff4e5] text-warning"
                          : "bg-[#fdecee] text-danger"
                    }`}
                  >
                    {row.attendanceRate}%
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MissingList({
  rows,
  selectedId,
  onSelect,
}: {
  rows: MissingAttendanceAlert[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (rows.length === 0) {
    return <EmptyList message="No missing submissions match your filters." />;
  }

  return (
    <div className="max-h-[34rem] min-w-0 overflow-auto">
      <table className="w-full min-w-[640px] text-left text-sm whitespace-nowrap">
        <thead className="sticky top-0 z-10 bg-surface text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-5 py-3 font-medium">Date</th>
            <th className="px-5 py-3 font-medium">Scope</th>
            <th className="px-5 py-3 font-medium">Location</th>
            <th className="px-5 py-3 font-medium">Expected</th>
            <th className="px-5 py-3 font-medium">Submitted</th>
            <th className="px-5 py-3 font-medium">Missing</th>
            <th className="px-5 py-3 font-medium">Supervisor</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = row.id === selectedId;
            return (
              <tr
                key={row.id}
                onClick={() => onSelect(row.id)}
                className={`cursor-pointer border-t border-border transition ${
                  selected ? "bg-primary-soft/40" : "hover:bg-surface"
                }`}
              >
                <td className="px-5 py-3.5 font-semibold text-navy">
                  {row.dateLabel}
                </td>
                <td className="px-5 py-3.5">
                  <p className="text-navy">
                    {row.clientCompany ?? "Internal"}
                  </p>
                  <p className="text-xs text-muted">{row.scope}</p>
                </td>
                <td className="px-5 py-3.5 text-muted">{row.location}</td>
                <td className="px-5 py-3.5 text-navy">{row.expectedCount}</td>
                <td className="px-5 py-3.5 text-muted">{row.submittedCount}</td>
                <td className="px-5 py-3.5">
                  <span className="inline-flex rounded-full bg-[#fdecee] px-2.5 py-1 text-xs font-semibold text-danger">
                    {row.missingCount}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-navy">{row.supervisor}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DetailShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-[28rem] flex-col">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-semibold text-navy">{title}</h2>
      </div>
      <div className="flex-1 px-5 py-5">{children}</div>
    </div>
  );
}

function DailyDetail({
  record,
  onStub,
  onEdit,
}: {
  record: AttendanceRecord | null;
  onStub: (title: string, description: string) => void;
  onEdit: () => void;
}) {
  if (!record) {
    return (
      <DetailShell title="Record detail">
        <p className="text-sm text-muted">Select a register entry to review.</p>
      </DetailShell>
    );
  }

  return (
    <DetailShell title="Record detail">
      <div className="flex items-start gap-3">
        <Avatar initials={record.initials} accent={record.accent} />
        <div className="min-w-0">
          <p className="font-semibold text-navy">{record.employeeName}</p>
          <p className="text-sm text-muted">
            {record.employeeNumber} · {record.jobTitle}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <StatusPill status={record.status} />
      </div>

      <dl className="mt-5 space-y-3 text-sm">
        <DetailRow label="Date" value={record.dateLabel} />
        <DetailRow
          label="Assignment"
          value={`${record.clientCompany ?? "Internal"} · ${record.workLocation}`}
        />
        <DetailRow label="Department" value={record.department} />
        <DetailRow label="Clock in" value={record.clockIn ?? "—"} />
        <DetailRow label="Clock out" value={record.clockOut ?? "—"} />
        <DetailRow
          label="Overtime"
          value={
            record.overtimeHours > 0
              ? `${record.overtimeHours.toFixed(1)} hours`
              : "—"
          }
        />
        <DetailRow
          label="Submitted by"
          value={`${record.submittedBy} · ${record.source}`}
        />
        <DetailRow label="Notes" value={record.notes ?? "—"} />
      </dl>

      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Edit status
        </button>
        <button
          type="button"
          onClick={() =>
            onStub(
              "Correction requested",
              "Approval workflow for attendance corrections will open here.",
            )
          }
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Request correction
        </button>
      </div>
    </DetailShell>
  );
}

function MonthlyDetail({
  record,
  onStub,
}: {
  record: MonthlyAttendanceSummary | null;
  onStub: (title: string, description: string) => void;
}) {
  if (!record) {
    return (
      <DetailShell title="Month summary">
        <p className="text-sm text-muted">Select an employee summary to review.</p>
      </DetailShell>
    );
  }

  return (
    <DetailShell title="Month summary">
      <div className="flex items-start gap-3">
        <Avatar initials={record.initials} accent={record.accent} />
        <div className="min-w-0">
          <p className="font-semibold text-navy">{record.employeeName}</p>
          <p className="text-sm text-muted">{record.employeeNumber}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <MiniMetric label="Present" value={`${record.presentDays}/${record.expectedDays}`} />
        <MiniMetric label="Absent" value={String(record.absentDays)} />
        <MiniMetric label="Late" value={String(record.lateDays)} />
        <MiniMetric label="Leave" value={String(record.leaveDays)} />
      </div>

      <dl className="mt-5 space-y-3 text-sm">
        <DetailRow
          label="Assignment"
          value={`${record.clientCompany ?? "Internal"} · ${record.workLocation}`}
        />
        <DetailRow label="Department" value={record.department} />
        <DetailRow
          label="Overtime"
          value={`${record.overtimeHours.toFixed(1)} hours`}
        />
        <DetailRow label="Attendance rate" value={`${record.attendanceRate}%`} />
      </dl>

      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={() =>
            onStub(
              "Payroll feed",
              "Attendance summary will sync into the next payroll run.",
            )
          }
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Send to payroll
        </button>
        <button
          type="button"
          onClick={() =>
            onStub(
              "Monthly detail",
              `${record.employeeName} · December 2026`,
            )
          }
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          View day breakdown
        </button>
      </div>
    </DetailShell>
  );
}

function MissingDetail({
  record,
  onStub,
}: {
  record: MissingAttendanceAlert | null;
  onStub: (title: string, description: string) => void;
}) {
  if (!record) {
    return (
      <DetailShell title="Missing submission">
        <p className="text-sm text-muted">Select an alert to follow up.</p>
      </DetailShell>
    );
  }

  return (
    <DetailShell title="Missing submission">
      <p className="text-lg font-semibold text-navy">{record.dateLabel}</p>
      <p className="mt-1 text-sm text-muted">{record.scope}</p>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <MiniMetric label="Expected" value={String(record.expectedCount)} />
        <MiniMetric label="Submitted" value={String(record.submittedCount)} />
        <MiniMetric label="Missing" value={String(record.missingCount)} />
      </div>

      <dl className="mt-5 space-y-3 text-sm">
        <DetailRow
          label="Client / scope"
          value={record.clientCompany ?? "Internal"}
        />
        <DetailRow label="Location" value={record.location} />
        <DetailRow label="Supervisor" value={record.supervisor} />
      </dl>

      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={() =>
            onStub(
              "Reminder queued",
              `${record.supervisor} will be notified about ${record.location}.`,
            )
          }
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Remind supervisor
        </button>
        <button
          type="button"
          onClick={() =>
            onStub(
              "Submit attendance",
              "Daily submission for this location will open here.",
            )
          }
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Submit now
        </button>
      </div>
    </DetailShell>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-navy">{value}</dd>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-3">
      <p className="text-[11px] font-medium text-muted">{label}</p>
      <p className="mt-1 text-lg font-semibold text-navy">{value}</p>
    </div>
  );
}

function EditAttendanceModal({
  record,
  saving,
  onClose,
  onSave,
}: {
  record: AttendanceRecord;
  saving: boolean;
  onClose: () => void;
  onSave: (next: {
    status: AttendanceStatus;
    clockIn: string;
    clockOut: string;
    overtimeHours: number;
    notes: string;
  }) => void;
}) {
  const [status, setStatus] = useState<AttendanceStatus>(record.status);
  const [clockIn, setClockIn] = useState(record.clockIn ?? "");
  const [clockOut, setClockOut] = useState(record.clockOut ?? "");
  const [overtimeHours, setOvertimeHours] = useState(
    String(record.overtimeHours),
  );
  const [notes, setNotes] = useState(record.notes ?? "");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <h2 className="text-lg font-semibold text-navy">Edit attendance</h2>
        <p className="mt-1 text-sm text-muted">
          {record.employeeName} · {record.dateLabel}
        </p>
        <div className="mt-4 space-y-3">
          <CustomSelect
            label="Status"
            value={status}
            onChange={(value) => setStatus(value as AttendanceStatus)}
            options={attendanceStatusOptions.map((option) => ({
              value: option,
              label: option,
            }))}
          />
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">
              Clock in
            </span>
            <input
              type="time"
              value={clockIn}
              onChange={(event) => setClockIn(event.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">
              Clock out
            </span>
            <input
              type="time"
              value={clockOut}
              onChange={(event) => setClockOut(event.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">
              Overtime hours
            </span>
            <input
              type="number"
              min={0}
              max={24}
              step={0.1}
              value={overtimeHours}
              onChange={(event) => setOvertimeHours(event.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">
              Notes
            </span>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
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
            type="button"
            disabled={saving}
            onClick={() =>
              onSave({
                status,
                clockIn,
                clockOut,
                overtimeHours: Number(overtimeHours) || 0,
                notes,
              })
            }
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
