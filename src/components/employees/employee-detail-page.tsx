"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import {
  getEmployee,
  updateEmployee,
  type ApiEmployeeCategory,
  type ApiEmployeeGender,
  type ApiEmployeeListItem,
  type ApiEmployeeStatus,
} from "@/lib/api";
import { initialsOf } from "@/lib/company-session";
import { toast } from "@/lib/toast";

const CATEGORY_LABELS: Record<ApiEmployeeCategory, string> = {
  internal: "Internal Employee",
  outsourced: "Outsourced Employee",
  candidate: "Candidate",
};

const STATUS_STYLES: Record<string, string> = {
  active: "bg-[#e8f9ea] text-primary",
  inactive: "bg-amber-50 text-amber-700",
  terminated: "bg-red-50 text-red-700",
};

type EditForm = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  category: ApiEmployeeCategory;
  status: ApiEmployeeStatus;
  jobTitle: string;
  qualification: string;
  gender: string;
  nationality: string;
  address: string;
  dateOfBirth: string;
  hireDate: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  notes: string;
};

function toEditForm(emp: ApiEmployeeListItem): EditForm {
  return {
    firstName: emp.firstName ?? "",
    lastName: emp.lastName ?? "",
    email: emp.email ?? "",
    phone: emp.phone ?? "",
    category: emp.category ?? "internal",
    status: (emp.status as ApiEmployeeStatus) ?? "active",
    jobTitle: emp.jobTitle ?? "",
    qualification: emp.qualification ?? "",
    gender: emp.gender ?? "",
    nationality: emp.nationality ?? "",
    address: emp.address ?? "",
    dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.slice(0, 10) : "",
    hireDate: emp.hireDate ? emp.hireDate.slice(0, 10) : "",
    emergencyContactName: emp.emergencyContactName ?? "",
    emergencyContactPhone: emp.emergencyContactPhone ?? "",
    notes: emp.notes ?? "",
  };
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function EmployeeDetailPage({ employeeId }: { employeeId: string }) {
  const { openSidebar } = useDashboardShell();
  const { can } = useCompanySession();
  const canEdit = can("employees.update");

  const [employee, setEmployee] = useState<ApiEmployeeListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EditForm | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEmployee(employeeId);
      setEmployee(data);
      setForm(toEditForm(data));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load employee details.",
      );
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error("Name required", "Enter both first name and last name.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateEmployee(employeeId, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        category: form.category,
        status: form.status,
        jobTitle: form.jobTitle.trim() || undefined,
        qualification: form.qualification.trim() || undefined,
        gender: (form.gender || null) as ApiEmployeeGender | null,
        nationality: form.nationality.trim() || undefined,
        address: form.address.trim() || undefined,
        dateOfBirth: form.dateOfBirth || null,
        hireDate: form.hireDate || null,
        emergencyContactName: form.emergencyContactName.trim() || undefined,
        emergencyContactPhone: form.emergencyContactPhone.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });
      setEmployee(updated);
      setForm(toEditForm(updated));
      setEditing(false);
      toast.success("Employee updated", `${updated.firstName} ${updated.lastName} saved.`);
    } catch (err) {
      toast.error(
        "Update failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const fullName = employee
    ? `${employee.firstName} ${employee.lastName}`.trim()
    : "Employee";

  return (
    <>
      <Topbar
        breadcrumb={`Workforce / Employees / ${fullName}`}
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-10 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/employees"
            className="text-sm font-semibold text-muted hover:text-navy"
          >
            ← Back to Employees
          </Link>
          {employee && canEdit && !editing ? (
            <button
              type="button"
              onClick={() => {
                setForm(toEditForm(employee));
                setEditing(true);
              }}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Edit employee
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-border bg-white p-8 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="h-6 w-52 animate-pulse rounded bg-surface" />
            <div className="mt-3 h-4 w-72 animate-pulse rounded bg-surface" />
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="h-12 animate-pulse rounded-xl bg-surface" />
              <div className="h-12 animate-pulse rounded-xl bg-surface" />
            </div>
          </div>
        ) : error || !employee ? (
          <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <h1 className="text-lg font-semibold text-navy">
              Unable to load employee
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              {error ?? "This employee record could not be found."}
            </p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-lg font-bold text-primary">
                {initialsOf(fullName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-semibold text-navy">{fullName}</h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      STATUS_STYLES[employee.status] ??
                      "bg-surface text-muted"
                    }`}
                  >
                    {employee.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {employee.employeeNumber}
                  {employee.jobTitle ? ` · ${employee.jobTitle}` : ""}
                  {` · ${CATEGORY_LABELS[employee.category] ?? employee.category}`}
                </p>
              </div>
            </div>

            {editing && form ? (
              <form
                onSubmit={(e) => void handleSave(e)}
                className="space-y-6 rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
              >
                <h2 className="text-base font-semibold text-navy">
                  Edit employee details
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="First name"
                    value={form.firstName}
                    required
                    onChange={(v) => setForm({ ...form, firstName: v })}
                  />
                  <Field
                    label="Last name"
                    value={form.lastName}
                    required
                    onChange={(v) => setForm({ ...form, lastName: v })}
                  />
                  <Field
                    label="Email"
                    type="email"
                    value={form.email}
                    onChange={(v) => setForm({ ...form, email: v })}
                  />
                  <Field
                    label="Phone"
                    value={form.phone}
                    onChange={(v) => setForm({ ...form, phone: v })}
                  />
                  <Field
                    label="Job title"
                    value={form.jobTitle}
                    onChange={(v) => setForm({ ...form, jobTitle: v })}
                  />
                  <Field
                    label="Qualification"
                    value={form.qualification}
                    onChange={(v) => setForm({ ...form, qualification: v })}
                  />
                  <SelectField
                    label="Category"
                    value={form.category}
                    options={[
                      { value: "internal", label: "Internal Employee" },
                      { value: "outsourced", label: "Outsourced Employee" },
                      { value: "candidate", label: "Candidate" },
                    ]}
                    onChange={(v) =>
                      setForm({ ...form, category: v as ApiEmployeeCategory })
                    }
                  />
                  <SelectField
                    label="Status"
                    value={form.status}
                    options={[
                      { value: "active", label: "Active" },
                      { value: "inactive", label: "Inactive" },
                      { value: "terminated", label: "Terminated" },
                    ]}
                    onChange={(v) =>
                      setForm({ ...form, status: v as ApiEmployeeStatus })
                    }
                  />
                  <Field
                    label="Hire date"
                    type="date"
                    value={form.hireDate}
                    onChange={(v) => setForm({ ...form, hireDate: v })}
                  />
                  <Field
                    label="Date of birth"
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(v) => setForm({ ...form, dateOfBirth: v })}
                  />
                  <SelectField
                    label="Gender"
                    value={form.gender}
                    options={[
                      { value: "", label: "Not specified" },
                      { value: "male", label: "Male" },
                      { value: "female", label: "Female" },
                      { value: "other", label: "Other" },
                      { value: "prefer_not_to_say", label: "Prefer not to say" },
                    ]}
                    onChange={(v) => setForm({ ...form, gender: v })}
                  />
                  <Field
                    label="Nationality"
                    value={form.nationality}
                    onChange={(v) => setForm({ ...form, nationality: v })}
                  />
                  <Field
                    label="Emergency contact name"
                    value={form.emergencyContactName}
                    onChange={(v) =>
                      setForm({ ...form, emergencyContactName: v })
                    }
                  />
                  <Field
                    label="Emergency contact phone"
                    value={form.emergencyContactPhone}
                    onChange={(v) =>
                      setForm({ ...form, emergencyContactPhone: v })
                    }
                  />
                </div>
                <Field
                  label="Address"
                  value={form.address}
                  onChange={(v) => setForm({ ...form, address: v })}
                />
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-navy">
                    Notes
                  </span>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-navy outline-none focus:border-primary focus:bg-white"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setEditing(false)}
                    className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
                  <h2 className="text-sm font-semibold text-navy">
                    Contact &amp; Personal
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <InfoRow label="Email" value={employee.email || "—"} />
                    <InfoRow label="Phone" value={employee.phone || "—"} />
                    <InfoRow label="Gender" value={employee.gender || "—"} />
                    <InfoRow
                      label="Date of birth"
                      value={formatDate(employee.dateOfBirth)}
                    />
                    <InfoRow
                      label="Nationality"
                      value={employee.nationality || "—"}
                    />
                    <InfoRow label="Address" value={employee.address || "—"} />
                  </dl>
                </section>

                <section className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
                  <h2 className="text-sm font-semibold text-navy">
                    Employment &amp; Emergency Contact
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <InfoRow
                      label="Employee ID"
                      value={employee.employeeNumber}
                    />
                    <InfoRow
                      label="Category"
                      value={
                        CATEGORY_LABELS[employee.category] ?? employee.category
                      }
                    />
                    <InfoRow
                      label="Job title"
                      value={employee.jobTitle || "—"}
                    />
                    <InfoRow
                      label="Qualification"
                      value={employee.qualification || "—"}
                    />
                    <InfoRow
                      label="Hire date"
                      value={formatDate(employee.hireDate)}
                    />
                    <InfoRow
                      label="Emergency contact"
                      value={
                        employee.emergencyContactName ||
                        employee.emergencyContactPhone
                          ? [
                              employee.emergencyContactName,
                              employee.emergencyContactPhone,
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : "—"
                      }
                    />
                    <InfoRow label="Notes" value={employee.notes || "—"} />
                  </dl>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-navy sm:text-right">{value}</dd>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-navy">
        {label}
      </span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-navy outline-none focus:border-primary focus:bg-white"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-navy">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-navy outline-none focus:border-primary focus:bg-white"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
