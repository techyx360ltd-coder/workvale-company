"use client";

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
  approvalRoleOptions,
  attendanceMethodOptions,
  billingModelOptions,
  carryoverRuleOptions,
  currencyOptions,
  defaultAttendanceSettings,
  defaultBillingSettings,
  defaultEmployeeSettings,
  defaultLeaveSettings,
  defaultPayrollSettings,
  duePeriodOptions,
  employeeIdGenerationOptions,
  employmentTypeOptions,
  invoiceGenerationOptions,
  leaveTypeOptions,
  overtimeRuleOptions,
  payrollFrequencyOptions,
  profileRequiredFieldOptions,
  salaryComponentOptions,
  salaryMethodOptions,
  submissionFrequencyOptions,
  workingDayOptions,
} from "@/lib/company-settings";
import { paymentTermsOptions } from "@/lib/add-contract-options";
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
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultPayrollSettings);
  const [saved, setSaved] = useState(defaultPayrollSettings);

  useEffect(() => {
    if (!settings) return;
    const next = settings.payroll as typeof defaultPayrollSettings;
    setForm(next);
    setSaved(next);
  }, [settings]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Payroll Settings"
        description="Configure payroll periods, salary components, deductions and payroll processing preferences."
      />
      <SettingsPanelBody>
        <NoteBanner>
          Salary components should remain configurable. Different employees and
          client contracts may use different arrangements.
        </NoteBanner>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSelect
            label="Payroll Frequency"
            value={form.frequency}
            onChange={(v) => setForm((prev) => ({ ...prev, frequency: v }))}
            options={payrollFrequencyOptions}
          />
          <FieldInput
            id="cutOff"
            label="Payroll Cut-off Date (day of month)"
            type="number"
            value={form.cutOffDate}
            onChange={(v) => setForm((prev) => ({ ...prev, cutOffDate: v }))}
          />
          <FieldInput
            id="paymentDate"
            label="Default Payment Date (day of month)"
            type="number"
            value={form.paymentDate}
            onChange={(v) => setForm((prev) => ({ ...prev, paymentDate: v }))}
          />
          <FieldSelect
            label="Default Currency"
            value={form.currency}
            onChange={(v) => setForm((prev) => ({ ...prev, currency: v }))}
            options={currencyOptions}
          />
          <FieldSelect
            label="Salary Calculation Method"
            value={form.salaryMethod}
            onChange={(v) => setForm((prev) => ({ ...prev, salaryMethod: v }))}
            options={salaryMethodOptions}
          />
          <FieldSelect
            label="Overtime Calculation Rules"
            value={form.overtimeRules}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, overtimeRules: v }))
            }
            options={overtimeRuleOptions}
          />
        </div>
        <div className="space-y-3">
          <ToggleRow
            label="Payroll Approval Requirements"
            description="Require approval before a payroll run is finalised."
            checked={form.approvalRequired}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, approvalRequired: v }))
            }
          />
          <ToggleRow
            label="Payslip Generation"
            description="Automatically generate payslips after payroll approval."
            checked={form.payslipGeneration}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, payslipGeneration: v }))
            }
          />
        </div>
        <CheckboxGroup
          label="Salary components"
          options={salaryComponentOptions}
          values={form.salaryComponents}
          onChange={(values) =>
            setForm((prev) => ({ ...prev, salaryComponents: values }))
          }
        />
      </SettingsPanelBody>
      <SettingsActions
        onSave={() =>
          persist(saveSection, "payroll", form, setSaved, "Payroll settings saved", "Periods and salary components updated.")
        }
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}

export function BillingSettingsPanel() {
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultBillingSettings);
  const [saved, setSaved] = useState(defaultBillingSettings);

  useEffect(() => {
    if (!settings) return;
    const next = settings.billing as typeof defaultBillingSettings;
    setForm(next);
    setSaved(next);
  }, [settings]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Billing Settings"
        description="Configure how your company bills its client companies for outsourced services and workforce management."
      />
      <SettingsPanelBody>
        <NoteBanner>
          Supported billing models (Per Employee Per Month, Fixed Monthly
          Contract Fee, Recruitment / Placement Fee, Hybrid Billing) are
          configurable per client contract. This page only sets company-wide
          defaults.
        </NoteBanner>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSelect
            label="Default Invoice Currency"
            value={form.invoiceCurrency}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, invoiceCurrency: v }))
            }
            options={currencyOptions}
          />
          <FieldSelect
            label="Default Payment Terms"
            value={form.paymentTerms}
            onChange={(v) => setForm((prev) => ({ ...prev, paymentTerms: v }))}
            options={paymentTermsOptions}
          />
          <FieldInput
            id="invoicePrefix"
            label="Invoice Number Prefix"
            value={form.invoicePrefix}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, invoicePrefix: v }))
            }
          />
          <FieldSelect
            label="Invoice Number Generation"
            value={form.invoiceGeneration}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, invoiceGeneration: v }))
            }
            options={invoiceGenerationOptions}
          />
          <FieldSelect
            label="Default Invoice Due Period"
            value={form.duePeriod}
            onChange={(v) => setForm((prev) => ({ ...prev, duePeriod: v }))}
            options={duePeriodOptions}
          />
          <FieldInput
            id="tax"
            label="Tax Configuration"
            value={form.taxConfiguration}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, taxConfiguration: v }))
            }
          />
        </div>
        <ToggleRow
          label="Invoice Approval Requirement"
          description="Require approval before invoices are sent to clients."
          checked={form.invoiceApprovalRequired}
          onChange={(v) =>
            setForm((prev) => ({ ...prev, invoiceApprovalRequired: v }))
          }
        />
        <div>
          <p className="mb-2 text-sm font-semibold text-navy">
            Supported billing models
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {billingModelOptions.map((model) => (
              <div
                key={model}
                className="rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm text-navy"
              >
                {model}
              </div>
            ))}
          </div>
        </div>
      </SettingsPanelBody>
      <SettingsActions
        onSave={() =>
          persist(saveSection, "billing", form, setSaved, "Billing settings saved", "Company-wide invoice defaults updated.")
        }
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}
