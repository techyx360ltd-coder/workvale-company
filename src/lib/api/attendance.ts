import { apiFetch } from "./client";

export type ApiAttendanceStatus =
  | "present"
  | "absent"
  | "late"
  | "on_leave"
  | "day_off";

export type ApiAttendanceSource =
  | "supervisor"
  | "manual"
  | "self_check_in"
  | "system";

export type ApiAttendanceRecord = {
  id: string;
  dateIso: string;
  dateLabel: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  status: ApiAttendanceStatus;
  clockIn: string | null;
  clockOut: string | null;
  overtimeHours: number;
  source: ApiAttendanceSource;
  submittedBy: string;
  notes: string | null;
};

export type ApiMonthlyAttendance = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  expectedDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  leaveDays: number;
  overtimeHours: number;
  attendanceRate: number;
};

export type ApiMissingAttendance = {
  id: string;
  dateIso: string;
  dateLabel: string;
  scope: string;
  clientId: string | null;
  clientCompany: string | null;
  location: string;
  expectedCount: number;
  submittedCount: number;
  missingCount: number;
  supervisor: string;
};

export type ApiDailyAttendanceResponse = {
  date: string;
  items: ApiAttendanceRecord[];
  stats: {
    present: number;
    absent: number;
    late: number;
    overtimeHours: number;
    submitted: number;
  };
};

export async function getDailyAttendance(params?: {
  date?: string;
  status?: ApiAttendanceStatus;
  clientId?: string;
  location?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.date) query.set("date", params.date);
  if (params?.status) query.set("status", params.status);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.location) query.set("location", params.location);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<ApiDailyAttendanceResponse>(
    `/attendance/daily${suffix}`,
    { method: "GET" },
    "Unable to load daily attendance.",
  );
}

export async function getMonthlyAttendance(params?: {
  year?: number;
  month?: number;
  clientId?: string;
  location?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.year) query.set("year", String(params.year));
  if (params?.month) query.set("month", String(params.month));
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.location) query.set("location", params.location);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ year: number; month: number; items: ApiMonthlyAttendance[] }>(
    `/attendance/monthly${suffix}`,
    { method: "GET" },
    "Unable to load monthly attendance.",
  );
}

export async function getMissingAttendance(params?: {
  date?: string;
  clientId?: string;
  location?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.date) query.set("date", params.date);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.location) query.set("location", params.location);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ date: string; items: ApiMissingAttendance[] }>(
    `/attendance/missing${suffix}`,
    { method: "GET" },
    "Unable to load missing attendance.",
  );
}

export async function upsertAttendanceRecord(payload: {
  employeeId: string;
  date: string;
  status: ApiAttendanceStatus;
  clockIn?: string | null;
  clockOut?: string | null;
  overtimeHours?: number;
  source?: ApiAttendanceSource;
  notes?: string | null;
}) {
  return apiFetch<ApiAttendanceRecord>(
    "/attendance/records",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to save attendance.",
  );
}

export async function submitAttendanceBatch(entries: {
  employeeId: string;
  date: string;
  status: ApiAttendanceStatus;
  clockIn?: string | null;
  clockOut?: string | null;
  overtimeHours?: number;
  source?: ApiAttendanceSource;
  notes?: string | null;
}[]) {
  return apiFetch<{ items: ApiAttendanceRecord[] }>(
    "/attendance/submit",
    {
      method: "POST",
      body: JSON.stringify({ entries }),
    },
    "Unable to submit attendance.",
  );
}
