"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FieldInput,
  FieldSelect,
} from "@/components/clients/form-fields";
import {
  CheckboxGroup,
  NoteBanner,
  SettingsActions,
  SettingsPanelBody,
  SettingsPanelHeader,
  ToggleRow,
} from "@/components/settings/settings-ui";
import { useCompanySettings } from "@/components/settings/company-settings-context";
import {
  getClientBillingPolicy,
  getPayrollPolicy,
  updateClientBillingPolicy,
  updatePayrollPolicy,
  type ApiClientBillingPolicy,
  type ApiPayrollOption,
  type ApiPayrollPolicy,
} from "@/lib/api";
import {
  approvalRoleOptions,
  attendanceMethodOptions,
  carryoverRuleOptions,
  currencyOptions,
  defaultAttendanceSettings,
  defaultEmployeeSettings,
  defaultLeaveSettings,
  employeeIdGenerationOptions,
  employmentTypeOptions,
  leaveTypeOptions,
  profileRequiredFieldOptions,
  submissionFrequencyOptions,
  workingDayOptions,
} from "@/lib/company-settings";
import { toast } from "@/lib/toast";

function persist<T>(
  saveSection: (section: string, data: unknown) => Promise<void>,
  section: string,
  form: T,
  setSaved: (value: T) => void,
  title: string,
  detail: string,
) {
  void saveSection(section, form)
    .then(() => {
      setSaved(form);
      toast.success(title, detail);
    })
    .catch((error: unknown) => {
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    });
}

export function EmployeeSettingsPanel() {
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultEmployeeSettings);
  const [saved, setSaved] = useState(defaultEmployeeSettings);

  useEffect(() => {
    if (!settings) return;
    const next = settings.employee as typeof defaultEmployeeSettings;
    setForm(next);
    setSaved(next);
  }, [settings]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Employee Settings"
        description="Configure how employee records, employment classifications and employee identification are managed within your company."
      />
      <SettingsPanelBody>
        <NoteBanner>
          Employment classifications include Internal Employee and Outsourced
          Employee. You can also configure which employee information is
          mandatory during registration.
        </NoteBanner>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldInput
            id="idPrefix"
            label="Employee ID Prefix"
            value={form.idPrefix}
            onChange={(v) => setForm((prev) => ({ ...prev, idPrefix: v }))}
          />
          <FieldSelect
            label="Employee ID Generation"
            value={form.idGeneration}
            onChange={(v) => setForm((prev) => ({ ...prev, idGeneration: v }))}
            options={employeeIdGenerationOptions}
          />
        </div>
        <CheckboxGroup
          label="Default Employment Types"
          options={employmentTypeOptions}
          values={form.defaultEmploymentTypes}
          onChange={(values) =>
            setForm((prev) => ({ ...prev, defaultEmploymentTypes: values }))
          }
        />
        <CheckboxGroup
          label="Employee Profile Required Fields"
          options={profileRequiredFieldOptions}
          values={form.requiredFields}
          onChange={(values) =>
            setForm((prev) => ({ ...prev, requiredFields: values }))
          }
        />
        <div className="space-y-3">
          <ToggleRow
            label="Allow Employee Self-Registration"
            description="Let candidates or new hires start their own employee profile."
            checked={form.allowSelfRegistration}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, allowSelfRegistration: v }))
            }
          />
          <ToggleRow
            label="Enable Employee Self-Service Portal"
            description="Give employees access to their portal for requests and profile updates."
            checked={form.enableSelfServicePortal}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, enableSelfServicePortal: v }))
            }
          />
          <ToggleRow
            label="Require Employee Document Upload"
            description="Require ID and employment documents during onboarding."
            checked={form.requireDocumentUpload}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, requireDocumentUpload: v }))
            }
          />
        </div>
      </SettingsPanelBody>
      <SettingsActions
        onSave={() =>
          persist(saveSection, "employee", form, setSaved, "Employee settings saved", "Identification and onboarding rules updated.")
        }
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}

export function AttendanceSettingsPanel() {
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultAttendanceSettings);
  const [saved, setSaved] = useState(defaultAttendanceSettings);

  useEffect(() => {
    if (!settings) return;
    const next = settings.attendance as typeof defaultAttendanceSettings;
    setForm(next);
    setSaved(next);
  }, [settings]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Attendance Settings"
        description="Configure attendance tracking rules, working hours and attendance reporting requirements."
      />
      <SettingsPanelBody>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSelect
            label="Attendance Tracking Method"
            value={form.trackingMethod}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, trackingMethod: v }))
            }
            options={attendanceMethodOptions}
          />
          <FieldSelect
            label="Attendance Submission Frequency"
            value={form.submissionFrequency}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, submissionFrequency: v }))
            }
            options={submissionFrequencyOptions}
          />
          <FieldInput
            id="workStart"
            label="Standard Work Start Time"
            type="time"
            value={form.workStartTime}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, workStartTime: v }))
            }
          />
          <FieldInput
            id="workEnd"
            label="Standard Work End Time"
            type="time"
            value={form.workEndTime}
            onChange={(v) => setForm((prev) => ({ ...prev, workEndTime: v }))}
          />
          <FieldInput
            id="grace"
            label="Grace Period for Late Arrival (minutes)"
            type="number"
            value={form.gracePeriodMinutes}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, gracePeriodMinutes: v }))
            }
          />
        </div>
        <CheckboxGroup
          label="Default Working Days"
          options={workingDayOptions}
          values={form.workingDays}
          onChange={(values) =>
            setForm((prev) => ({ ...prev, workingDays: values }))
          }
        />
        <div className="space-y-3">
          <ToggleRow
            label="Overtime Tracking"
            checked={form.overtimeTracking}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, overtimeTracking: v }))
            }
          />
          <ToggleRow
            label="Attendance Correction Approval"
            description="Require approval before attendance corrections take effect."
            checked={form.correctionApproval}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, correctionApproval: v }))
            }
          />
          <ToggleRow
            label="Allow Client Supervisors to Submit Attendance"
            checked={form.allowClientSupervisorSubmit}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, allowClientSupervisorSubmit: v }))
            }
          />
          <ToggleRow
            label="Enable Employee Attendance Submission"
            checked={form.enableEmployeeSubmit}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, enableEmployeeSubmit: v }))
            }
          />
          <ToggleRow
            label="Require Attendance Remarks for Absence"
            checked={form.requireAbsenceRemarks}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, requireAbsenceRemarks: v }))
            }
          />
        </div>
      </SettingsPanelBody>
      <SettingsActions
        onSave={() =>
          persist(saveSection, "attendance", form, setSaved, "Attendance settings saved", "Working hours and submission rules updated.")
        }
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}

export function LeaveSettingsPanel() {
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultLeaveSettings);
  const [saved, setSaved] = useState(defaultLeaveSettings);

  useEffect(() => {
    if (!settings) return;
    const next = settings.leave as typeof defaultLeaveSettings;
    setForm(next);
    setSaved(next);
  }, [settings]);

  function addStage() {
    const next = approvalRoleOptions.find(
      (role) => !form.approvalStages.includes(role),
    );
    if (!next) {
      toast.info("Approval stages", "All available roles are already in the workflow.");
      return;
    }
    setForm((prev) => ({
      ...prev,
      approvalStages: [...prev.approvalStages, next],
    }));
  }

  function removeStage(index: number) {
    setForm((prev) => ({
      ...prev,
      approvalStages: prev.approvalStages.filter((_, i) => i !== index),
    }));
  }

  function moveStage(index: number, direction: -1 | 1) {
    setForm((prev) => {
      const stages = [...prev.approvalStages];
      const target = index + direction;
      if (target < 0 || target >= stages.length) return prev;
      [stages[index], stages[target]] = [stages[target], stages[index]];
      return { ...prev, approvalStages: stages };
    });
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Leave Settings"
        description="Manage leave types, entitlement rules and approval configurations for employees."
      />
      <SettingsPanelBody>
        <CheckboxGroup
          label="Leave Types"
          options={leaveTypeOptions}
          values={form.leaveTypes}
          onChange={(values) =>
            setForm((prev) => ({ ...prev, leaveTypes: values }))
          }
        />
        <div className="grid gap-4 md:grid-cols-2">
          <FieldInput
            id="annual"
            label="Default Annual Leave Entitlement (days)"
            type="number"
            value={form.annualEntitlement}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, annualEntitlement: v }))
            }
          />
          <FieldSelect
            label="Leave Carryover Rules"
            value={form.carryoverRule}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, carryoverRule: v }))
            }
            options={carryoverRuleOptions}
          />
          <FieldInput
            id="notice"
            label="Minimum Leave Notice Period (days)"
            type="number"
            value={form.minimumNoticeDays}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, minimumNoticeDays: v }))
            }
          />
        </div>
        <div className="space-y-3">
          <ToggleRow
            label="Allow Half-Day Leave"
            checked={form.allowHalfDay}
            onChange={(v) => setForm((prev) => ({ ...prev, allowHalfDay: v }))}
          />
          <ToggleRow
            label="Allow Negative Leave Balance"
            checked={form.allowNegativeBalance}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, allowNegativeBalance: v }))
            }
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-navy">
                Leave approval workflow
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Configure who reviews and approves leave requests. Stages run in
                order.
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
            {form.approvalStages.map((stage, index) => (
              <li
                key={`${stage}-${index}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-white px-3 py-2.5"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-xs font-semibold text-navy">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-navy">
                  {stage}
                </span>
                <button
                  type="button"
                  onClick={() => moveStage(index, -1)}
                  className="text-xs font-semibold text-muted hover:text-navy"
                >
                  Up
                </button>
                <button
                  type="button"
                  onClick={() => moveStage(index, 1)}
                  className="text-xs font-semibold text-muted hover:text-navy"
                >
                  Down
                </button>
                <button
                  type="button"
                  onClick={() => removeStage(index)}
                  className="text-xs font-semibold text-danger hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted">
            Example: Employee → Client Supervisor → Company HR
          </p>
        </div>
      </SettingsPanelBody>
      <SettingsActions
        onSave={() =>
          persist(saveSection, "leave", form, setSaved, "Leave settings saved", "Entitlements and approval workflow updated.")
        }
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}

export function PayrollSettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ApiPayrollPolicy | null>(null);
  const [saved, setSaved] = useState<ApiPayrollPolicy | null>(null);
  const [options, setOptions] = useState<Record<string, ApiPayrollOption[]>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await getPayrollPolicy();
        if (cancelled) return;
        setForm(data.policy);
        setSaved(data.policy);
        setOptions(data.options);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load payroll settings",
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
  }, []);

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const data = await updatePayrollPolicy(form);
      setForm(data.policy);
      setSaved(data.policy);
      toast.success(
        "Payroll settings saved",
        "Company payroll policy is ready for salary structures and runs.",
      );
    } catch (error) {
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function selectOptions(key: string) {
    return options[key] ?? [];
  }

  function optionLabels(key: string): Record<string, string> {
    return Object.fromEntries(
      (options[key] ?? []).map((row) => [row.value, row.label]),
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Payroll Settings"
        description="Configure how this company runs payroll — frequency, overtime, attendance gates, and approval."
      />
      <SettingsPanelBody>
        <NoteBanner>
          Pay components (allowances and deductions) are managed on the Payroll
          page. Policy here is the company default for every future payroll run.
        </NoteBanner>
        {loading || !form ? (
          <p className="text-sm text-muted">Loading payroll policy…</p>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldSelect
                label="Payroll frequency"
                value={form.frequency}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          frequency: v as ApiPayrollPolicy["frequency"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("frequencies")}
              />
              <FieldSelect
                label="Default population"
                value={form.defaultPopulation}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          defaultPopulation:
                            v as ApiPayrollPolicy["defaultPopulation"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("populations")}
              />
              <FieldInput
                id="cutOffDay"
                label="Cut-off day of month"
                type="number"
                value={String(form.cutOffDay)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, cutOffDay: Number(v) || 1 } : prev,
                  )
                }
              />
              <FieldInput
                id="paymentDay"
                label="Default payment day of month"
                type="number"
                value={String(form.paymentDay)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, paymentDay: Number(v) || 1 } : prev,
                  )
                }
              />
              <FieldInput
                id="currency"
                label="Currency"
                value={form.currency}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, currency: v.toUpperCase() } : prev,
                  )
                }
              />
              <FieldSelect
                label="Default pay type"
                value={form.defaultPayType}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          defaultPayType: v as ApiPayrollPolicy["defaultPayType"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("payTypes")}
              />
              <FieldInput
                id="workDays"
                label="Standard work days / week"
                type="number"
                value={String(form.standardWorkDaysPerWeek)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          standardWorkDaysPerWeek: Number(v) || 1,
                        }
                      : prev,
                  )
                }
              />
              <FieldInput
                id="workHours"
                label="Standard hours / day"
                type="number"
                value={String(form.standardHoursPerDay)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, standardHoursPerDay: Number(v) || 1 }
                      : prev,
                  )
                }
              />
              <FieldSelect
                label="Overtime mode"
                value={form.overtimeMode}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          overtimeMode: v as ApiPayrollPolicy["overtimeMode"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("overtimeModes")}
              />
              <FieldSelect
                label="Attendance gate"
                value={form.attendanceGate}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          attendanceGate:
                            v as ApiPayrollPolicy["attendanceGate"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("attendanceGates")}
              />
              <FieldSelect
                label="Approval mode"
                value={form.approvalMode}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          approvalMode: v as ApiPayrollPolicy["approvalMode"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("approvalModes")}
              />
              <FieldInput
                id="otMultiplier"
                label="OT multiplier"
                type="number"
                value={String(form.overtimeMultiplier)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, overtimeMultiplier: Number(v) || 1 }
                      : prev,
                  )
                }
              />
              <FieldInput
                id="weekendOt"
                label="Weekend / holiday OT multiplier"
                type="number"
                value={String(form.weekendOvertimeMultiplier)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          weekendOvertimeMultiplier: Number(v) || 1,
                        }
                      : prev,
                  )
                }
              />
            </div>
            <CheckboxGroup
              label="Attendance statuses that reduce pay"
              options={(options.unpaidAttendanceStatuses ?? []).map(
                (row) => row.value,
              )}
              optionLabels={optionLabels("unpaidAttendanceStatuses")}
              values={form.unpaidAttendanceStatuses}
              onChange={(values) =>
                setForm((prev) =>
                  prev ? { ...prev, unpaidAttendanceStatuses: values } : prev,
                )
              }
            />
            <div className="space-y-3">
              <ToggleRow
                label="Unpaid leave reduces pay"
                description="Approved unpaid leave days reduce payable days in a run."
                checked={form.unpaidLeaveReducesPay}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, unpaidLeaveReducesPay: v } : prev,
                  )
                }
              />
              <ToggleRow
                label="Generate payslips on lock"
                description="Create employee payslip snapshots when a period is locked."
                checked={form.payslipOnLock}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, payslipOnLock: v } : prev,
                  )
                }
              />
              <ToggleRow
                label="Allow reopen of locked periods"
                description="If enabled, authorised users can reopen a locked run with an audit trail."
                checked={form.allowReopenLocked}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, allowReopenLocked: v } : prev,
                  )
                }
              />
            </div>
            <Link
              href="/payroll"
              className="inline-flex text-sm font-semibold text-primary hover:underline"
            >
              Manage pay components on the Payroll page →
            </Link>
          </>
        )}
      </SettingsPanelBody>
      <SettingsActions
        onSave={() => void save()}
        onCancel={() => saved && setForm(saved)}
        busy={saving || loading || !form}
      />
    </section>
  );
}

export function BillingSettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ApiClientBillingPolicy | null>(null);
  const [saved, setSaved] = useState<ApiClientBillingPolicy | null>(null);
  const [options, setOptions] = useState<Record<string, ApiPayrollOption[]>>(
    {},
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await getClientBillingPolicy();
        if (cancelled) return;
        setForm(data.policy);
        setSaved(data.policy);
        setOptions(data.options);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load billing settings",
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
  }, []);

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const data = await updateClientBillingPolicy(form);
      setForm(data.policy);
      setSaved(data.policy);
      toast.success(
        "Billing settings saved",
        "Client invoice defaults are ready for billing periods.",
      );
    } catch (error) {
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function selectOptions(key: string) {
    return options[key] ?? [];
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Client billing settings"
        description="Company-wide defaults for how you invoice client companies. Per-contract models can override these."
      />
      <SettingsPanelBody>
        <NoteBanner>
          This is client revenue billing — separate from WorkVale platform
          subscription invoices and from payroll cost. Invoice runs come next.
        </NoteBanner>
        {loading || !form ? (
          <p className="text-sm text-muted">Loading billing policy…</p>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldInput
                id="billingCurrency"
                label="Invoice currency"
                value={form.currency}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, currency: v.toUpperCase() } : prev,
                  )
                }
              />
              <FieldInput
                id="invoicePrefix"
                label="Invoice number prefix"
                value={form.invoicePrefix}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, invoicePrefix: v } : prev,
                  )
                }
              />
              <FieldSelect
                label="Generation mode"
                value={form.generationMode}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          generationMode: v as ApiClientBillingPolicy["generationMode"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("generationModes")}
              />
              <FieldSelect
                label="Default billing model"
                value={form.defaultBillingModel}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          defaultBillingModel:
                            v as ApiClientBillingPolicy["defaultBillingModel"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("billingModels")}
              />
              <FieldSelect
                label="Due days"
                value={String(form.dueDays)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, dueDays: Number(v) || 30 } : prev,
                  )
                }
                options={selectOptions("dueDayPresets")}
              />
              <FieldInput
                id="paymentTerms"
                label="Payment terms label"
                value={form.paymentTermsLabel}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, paymentTermsLabel: v } : prev,
                  )
                }
              />
              <FieldSelect
                label="Tax mode"
                value={form.taxMode}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          taxMode: v as ApiClientBillingPolicy["taxMode"],
                        }
                      : prev,
                  )
                }
                options={selectOptions("taxModes")}
              />
              <FieldInput
                id="taxRate"
                label="Tax rate (%)"
                value={String(form.taxRate)}
                onChange={(v) =>
                  setForm((prev) =>
                    prev
                      ? { ...prev, taxRate: Number(v) || 0 }
                      : prev,
                  )
                }
              />
              <FieldInput
                id="taxLabel"
                label="Tax label"
                value={form.taxLabel}
                onChange={(v) =>
                  setForm((prev) =>
                    prev ? { ...prev, taxLabel: v } : prev,
                  )
                }
              />
            </div>
            <CheckboxGroup
              label="Billable attendance statuses"
              options={selectOptions("billableAttendanceStatuses").map(
                (row) => row.value,
              )}
              optionLabels={Object.fromEntries(
                selectOptions("billableAttendanceStatuses").map((row) => [
                  row.value,
                  row.label,
                ]),
              )}
              values={form.billableAttendanceStatuses}
              onChange={(values) =>
                setForm((prev) =>
                  prev
                    ? { ...prev, billableAttendanceStatuses: values }
                    : prev,
                )
              }
            />
            <ToggleRow
              label="Require invoice approval"
              description="Use the Client Billing approval workflow before issue."
              checked={form.approvalRequired}
              onChange={(v) =>
                setForm((prev) =>
                  prev ? { ...prev, approvalRequired: v } : prev,
                )
              }
            />
            <ToggleRow
              label="Warn if payroll still unlocked"
              description="When issuing, flag overlapping outsourced payroll that is not locked yet."
              checked={form.warnIfPayrollUnlocked}
              onChange={(v) =>
                setForm((prev) =>
                  prev ? { ...prev, warnIfPayrollUnlocked: v } : prev,
                )
              }
            />
          </>
        )}
      </SettingsPanelBody>
      <SettingsActions
        busy={saving || loading || !form}
        onSave={() => void save()}
        onCancel={() => saved && setForm(saved)}
      />
    </section>
  );
}
