import type {
  ApiAttendanceRecord,
  ApiAttendanceSource,
  ApiAttendanceStatus,
  ApiMissingAttendance,
  ApiMonthlyAttendance,
} from "@/lib/api";
import { initialsOf } from "@/lib/company-session";
import type {
  AttendanceRecord,
  AttendanceSource,
  AttendanceStatus,
  MissingAttendanceAlert,
  MonthlyAttendanceSummary,
} from "@/lib/demo-attendance";

const ACCENTS = [
  "#08bb1e",
  "#2857FF",
  "#d4921a",
  "#1f9e8f",
  "#e11d48",
  "#7c3aed",
  "#0ea5e9",
  "#64748b",
];

function accentForId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash + id.charCodeAt(i) * (i + 1)) % ACCENTS.length;
  }
  return ACCENTS[hash] ?? ACCENTS[0];
}

const STATUS_FROM_API: Record<ApiAttendanceStatus, AttendanceStatus> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  on_leave: "On leave",
  day_off: "Day off",
};

const STATUS_TO_API: Record<AttendanceStatus, ApiAttendanceStatus> = {
  Present: "present",
  Absent: "absent",
  Late: "late",
  "On leave": "on_leave",
  "Day off": "day_off",
};

const SOURCE_FROM_API: Record<ApiAttendanceSource, AttendanceSource> = {
  supervisor: "Supervisor",
  manual: "Manual entry",
  self_check_in: "Self check-in",
  system: "System",
};

export function toApiAttendanceStatus(status: AttendanceStatus) {
  return STATUS_TO_API[status];
}

export function mapApiAttendanceRecord(
  item: ApiAttendanceRecord,
): AttendanceRecord {
  return {
    id: item.id,
    dateIso: item.dateIso,
    dateLabel: item.dateLabel,
    employeeId: item.employeeId,
    employeeNumber: item.employeeNumber,
    employeeName: item.employeeName,
    initials: initialsOf(item.employeeName),
    accent: accentForId(item.employeeId),
    jobTitle: item.jobTitle,
    department: item.department,
    workLocation: item.workLocation,
    clientCompany: item.clientCompany,
    status: STATUS_FROM_API[item.status] ?? "Present",
    clockIn: item.clockIn,
    clockOut: item.clockOut,
    overtimeHours: item.overtimeHours,
    source: SOURCE_FROM_API[item.source] ?? "Supervisor",
    submittedBy: item.submittedBy,
    notes: item.notes,
  };
}

export function mapApiMonthlyAttendance(
  item: ApiMonthlyAttendance,
): MonthlyAttendanceSummary {
  return {
    id: item.id,
    employeeId: item.employeeId,
    employeeNumber: item.employeeNumber,
    employeeName: item.employeeName,
    initials: initialsOf(item.employeeName),
    accent: accentForId(item.employeeId),
    clientCompany: item.clientCompany,
    department: item.department,
    workLocation: item.workLocation,
    expectedDays: item.expectedDays,
    presentDays: item.presentDays,
    absentDays: item.absentDays,
    lateDays: item.lateDays,
    leaveDays: item.leaveDays,
    overtimeHours: item.overtimeHours,
    attendanceRate: item.attendanceRate,
  };
}

export function mapApiMissingAttendance(
  item: ApiMissingAttendance,
): MissingAttendanceAlert {
  return {
    id: item.id,
    dateIso: item.dateIso,
    dateLabel: item.dateLabel,
    scope: item.scope,
    clientCompany: item.clientCompany,
    location: item.location,
    expectedCount: item.expectedCount,
    submittedCount: item.submittedCount,
    missingCount: item.missingCount,
    supervisor: item.supervisor,
  };
}
