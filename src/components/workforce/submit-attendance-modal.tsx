"use client";

import { useEffect, useMemo, useState } from "react";
import {
  listEmployees,
  submitAttendanceBatch,
  type ApiEmployeeListItem,
} from "@/lib/api";
import { toApiAttendanceStatus } from "@/lib/attendance-api";
import {
  attendanceStatusOptions,
  type AttendanceStatus,
} from "@/lib/demo-attendance";
import { toast } from "@/lib/toast";

type DraftRow = {
  selected: boolean;
  status: AttendanceStatus;
  clockIn: string;
  clockOut: string;
  overtimeHours: string;
};

export function SubmitAttendanceModal({
  initialDate,
  initialLocation,
  onClose,
  onSubmitted,
}: {
  initialDate: string;
  initialLocation?: string | null;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const [date, setDate] = useState(initialDate);
  const [search, setSearch] = useState(initialLocation ?? "");
  const [employees, setEmployees] = useState<ApiEmployeeListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});

  useEffect(() => {
    let cancelled = false;
    listEmployees({ status: "active" })
      .then((rows) => {
        if (cancelled) return;
        setEmployees(rows);
        const initial: Record<string, DraftRow> = {};
        for (const emp of rows) {
          initial[emp.id] = {
            selected: true,
            status: "Present",
            clockIn: "08:00",
            clockOut: "17:00",
            overtimeHours: "0",
          };
        }
        setDrafts(initial);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          toast.error(
            "Unable to load employees",
            err instanceof Error ? err.message : "Try again.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((emp) => {
      const name = `${emp.firstName} ${emp.lastName}`.toLowerCase();
      return (
        name.includes(q) ||
        (emp.employeeNumber ?? "").toLowerCase().includes(q) ||
        (emp.jobTitle ?? "").toLowerCase().includes(q) ||
        (emp.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [employees, search]);

  const selectedCount = useMemo(
    () => visible.filter((emp) => drafts[emp.id]?.selected).length,
    [visible, drafts],
  );

  function updateDraft(id: string, patch: Partial<DraftRow>) {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? {
          selected: true,
          status: "Present",
          clockIn: "08:00",
          clockOut: "17:00",
          overtimeHours: "0",
        }),
        ...patch,
      },
    }));
  }

  function setAllSelected(selected: boolean) {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const emp of visible) {
        next[emp.id] = {
          ...(next[emp.id] ?? {
            selected,
            status: "Present",
            clockIn: "08:00",
            clockOut: "17:00",
            overtimeHours: "0",
          }),
          selected,
        };
      }
      return next;
    });
  }

  async function handleSubmit() {
    const entries = visible
      .filter((emp) => drafts[emp.id]?.selected)
      .map((emp) => {
        const row = drafts[emp.id]!;
        const isPresent = row.status === "Present" || row.status === "Late";
        const ot = Number(row.overtimeHours);
        return {
          employeeId: emp.id,
          date,
          status: toApiAttendanceStatus(row.status),
          clockIn: isPresent && row.clockIn.trim() ? row.clockIn.trim() : null,
          clockOut:
            isPresent && row.clockOut.trim() ? row.clockOut.trim() : null,
          overtimeHours: Number.isFinite(ot) && ot > 0 ? ot : 0,
          source: "supervisor" as const,
        };
      });

    if (entries.length === 0) {
      toast.error("No employees selected", "Select at least one employee.");
      return;
    }

    setSubmitting(true);
    try {
      await submitAttendanceBatch(entries);
      toast.success(
        "Attendance submitted",
        `Saved ${entries.length} record${entries.length === 1 ? "" : "s"} for ${date}.`,
      );
      onSubmitted();
      onClose();
    } catch (err) {
      toast.error(
        "Submission failed",
        err instanceof Error ? err.message : "Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Submit attendance"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-navy">
              Submit attendance
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Mark daily attendance for active employees and save in one batch.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm font-medium text-muted hover:bg-surface hover:text-navy"
          >
            Close
          </button>
        </div>

        <div className="grid gap-3 border-b border-border bg-surface/50 px-6 py-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              Date
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              Filter by employee, department, or location
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary"
            />
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">
          {loading ? (
            <p className="py-10 text-center text-sm text-muted">
              Loading active employees…
            </p>
          ) : visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No active employees match your filter.
            </p>
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between text-xs text-muted">
                <span>
                  {selectedCount} of {visible.length} selected
                </span>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setAllSelected(true)}
                    className="font-semibold text-primary hover:underline"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllSelected(false)}
                    className="font-semibold text-muted hover:text-navy hover:underline"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="divide-y divide-border rounded-xl border border-border">
                {visible.map((emp) => {
                  const row = drafts[emp.id];
                  if (!row) return null;
                  const showTimes =
                    row.status === "Present" || row.status === "Late";
                  return (
                    <div
                      key={emp.id}
                      className="flex flex-wrap items-center gap-3 px-3 py-2.5 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={row.selected}
                        onChange={(e) =>
                          updateDraft(emp.id, { selected: e.target.checked })
                        }
                        aria-label={`Select ${emp.firstName} ${emp.lastName}`}
                        className="h-4 w-4 accent-primary"
                      />
                      <div className="min-w-[160px] flex-1">
                        <p className="font-medium text-navy">
                          {emp.firstName} {emp.lastName}
                        </p>
                        <p className="text-xs text-muted">
                          {emp.employeeNumber ?? "—"}
                          {emp.jobTitle ? ` · ${emp.jobTitle}` : ""}
                        </p>
                      </div>
                      <select
                        value={row.status}
                        onChange={(e) =>
                          updateDraft(emp.id, {
                            status: e.target.value as AttendanceStatus,
                          })
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-navy"
                      >
                        {attendanceStatusOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {showTimes ? (
                        <>
                          <input
                            type="time"
                            value={row.clockIn}
                            onChange={(e) =>
                              updateDraft(emp.id, { clockIn: e.target.value })
                            }
                            aria-label="Clock in"
                            className="h-9 rounded-lg border border-border bg-surface px-2 text-xs text-navy"
                          />
                          <input
                            type="time"
                            value={row.clockOut}
                            onChange={(e) =>
                              updateDraft(emp.id, { clockOut: e.target.value })
                            }
                            aria-label="Clock out"
                            className="h-9 rounded-lg border border-border bg-surface px-2 text-xs text-navy"
                          />
                          <input
                            type="number"
                            min={0}
                            max={16}
                            step={0.5}
                            value={row.overtimeHours}
                            onChange={(e) =>
                              updateDraft(emp.id, {
                                overtimeHours: e.target.value,
                              })
                            }
                            aria-label="Overtime hours"
                            title="Overtime hours"
                            className="h-9 w-16 rounded-lg border border-border bg-surface px-2 text-xs text-navy"
                          />
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || loading || selectedCount === 0}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting
              ? "Submitting…"
              : `Submit ${selectedCount} record${selectedCount === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
