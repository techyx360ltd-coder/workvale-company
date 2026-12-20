"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  FieldSelect,
} from "@/components/clients/form-fields";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  NoteBanner,
  SettingsActions,
  SettingsPanelBody,
  SettingsPanelHeader,
  StatDisplay,
  ToggleRow,
} from "@/components/settings/settings-ui";
import { DataTable } from "@/components/ui/data-table";
import { useCompanySettings } from "@/components/settings/company-settings-context";
import {
  createDefaultNotificationMatrix,
  notificationCategories,
  notificationChannels,
  passwordRequirementOptions,
  sessionTimeoutOptions,
  type NotificationMatrix,
  type SecuritySettingsData,
} from "@/lib/company-settings";
import {
  downloadCompanyPlatformInvoicePdf,
  listCompanyPlatformInvoices,
  startPlatformInvoiceCheckout,
  type ApiCompanyPlatformInvoice,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";

function formatUsage(used: number, allowance: number) {
  if (!allowance || allowance <= 0) return `${used} / Unlimited`;
  return `${used} / ${allowance}`;
}

export function RolesPermissionsPanel() {
  const router = useRouter();
  const { settings } = useCompanySettings();
  const roles = settings?.roles ?? [];

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Roles & Permissions"
        description="Manage staff access to your company workspace and control which modules and information they can access."
      />
      <SettingsPanelBody>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => router.push("/roles-permissions?action=create-role")}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Create Custom Role
          </button>
          <button
            type="button"
            onClick={() => router.push("/roles-permissions?tab=roles")}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Assign Permissions
          </button>
          <button
            type="button"
            onClick={() => router.push("/roles-permissions?tab=staff")}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Manage Staff Access
          </button>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-navy">Available Roles</p>
          <div className="grid gap-3">
            {roles.map((role) => (
              <article
                key={role.name}
                className="rounded-xl border border-border bg-surface/50 px-4 py-3"
              >
                <p className="text-sm font-semibold text-navy">{role.name}</p>
                <p className="mt-1 text-xs text-muted">{role.description}</p>
              </article>
            ))}
          </div>
        </div>
      </SettingsPanelBody>
      <div className="border-t border-border px-6 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => router.push("/roles-permissions")}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Manage Roles & Permissions
        </button>
      </div>
    </section>
  );
}

export function SecuritySettingsPanel() {
  const router = useRouter();
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(
    () => settings!.security as SecuritySettingsData,
  );
  const [saved, setSaved] = useState(
    () => settings!.security as SecuritySettingsData,
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Security Settings"
        description="Protect your company workspace and manage security preferences."
      />
      <SettingsPanelBody>
        <div className="space-y-3">
          <ToggleRow
            label="Require two-step verification for all staff"
            description="Off by default: staff can still turn it on for themselves. When on, staff without it are prompted to set it up and cannot turn it off; nobody is locked out."
            checked={form.twoFactorEnabled}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, twoFactorEnabled: v }))
            }
          />
          <ToggleRow
            label="Verify new devices"
            description="When on, signing in from a browser or device a staff member hasn't used before requires a 6-digit code sent to their email (or their two-step code, if they use it)."
            checked={form.restrictUnknownDevices}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, restrictUnknownDevices: v }))
            }
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSelect
            label="Password Requirements (new passwords)"
            value={form.passwordRequirements}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, passwordRequirements: v }))
            }
            options={passwordRequirementOptions}
          />
          <FieldSelect
            label="Sign Out After Inactivity"
            value={form.sessionTimeout}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, sessionTimeout: v }))
            }
            options={sessionTimeoutOptions}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <StatDisplay label="Your Login Activity" value={form.loginActivitySummary} />
        </div>
      </SettingsPanelBody>
      <div className="flex flex-wrap gap-2 border-t border-border px-6 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => {
            void saveSection("security", form)
              .then(() => {
                setSaved(form);
                toast.success(
                  "Security settings updated",
                  "Workspace protection preferences saved.",
                );
              })
              .catch((error: unknown) => {
                toast.error(
                  "Unable to save",
                  error instanceof Error ? error.message : "Please try again.",
                );
              });
          }}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Update Security Settings
        </button>
        <button
          type="button"
          onClick={() =>
            router.push("/company-settings?section=account-security")
          }
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          My Sessions & Login History
        </button>
        <button
          type="button"
          onClick={() => setForm(saved)}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:text-navy"
        >
          Cancel
        </button>
      </div>
    </section>
  );
}

export function SubscriptionBillingPanel() {
  const { settings } = useCompanySettings();
  const { session } = useCompanySession();
  const data = settings!.subscription;
  const limits = session?.entitlement?.limits;
  const usage = session?.entitlement?.usage;
  const seatsAllowance =
    limits?.employeeAllowance && limits.employeeAllowance > 0
      ? String(limits.employeeAllowance)
      : data.employeeAllowance;
  const seatsUsed =
    usage != null ? String(usage.seatsUsed) : data.employeeUsage;
  const apiKeysLabel =
    usage && limits
      ? formatUsage(usage.apiKeysUsed, limits.maxApiKeys)
      : "—";
  const webhooksLabel =
    usage && limits
      ? formatUsage(usage.webhooksUsed, limits.maxWebhooks)
      : "—";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Subscription & Billing"
        description="Manage your Workvale subscription, monitor usage and view your platform billing information."
      />
      <SettingsPanelBody>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatDisplay label="Current Plan" value={data.currentPlan} />
          <StatDisplay
            label="Subscription Status"
            value={data.status}
            hint="Workspace access is active"
          />
          <StatDisplay label="Billing Cycle" value={data.billingCycle} />
          <StatDisplay label="Employee Allowance" value={seatsAllowance} />
          <StatDisplay
            label="Current Employee Usage"
            value={seatsUsed}
            hint={`${seatsUsed} of ${seatsAllowance} seats used`}
          />
          <StatDisplay label="API keys" value={apiKeysLabel} />
          <StatDisplay label="Webhooks" value={webhooksLabel} />
          <StatDisplay label="Next Renewal Date" value={data.nextRenewalDate} />
          <StatDisplay
            label="Subscription Amount"
            value={data.subscriptionAmount}
          />
        </div>
      </SettingsPanelBody>
      <div className="flex flex-wrap gap-2 border-t border-border px-6 py-4 sm:px-8">
        <button
          type="button"
          onClick={() =>
            toast.info("Upgrade Plan", "Plan upgrade options will open next.")
          }
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Upgrade Plan
        </button>
        <button
          type="button"
          onClick={() =>
            toast.info(
              "Change Billing Cycle",
              "Billing cycle changes will be available next.",
            )
          }
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Change Billing Cycle
        </button>
      </div>
      <PlatformInvoicesList />
    </section>
  );
}

const INVOICE_STATUS_STYLES: Record<ApiCompanyPlatformInvoice["status"], string> = {
  open: "bg-blue-50 text-blue-700",
  overdue: "bg-red-50 text-red-700",
  paid: "bg-emerald-50 text-emerald-700",
  void: "bg-surface text-muted",
};

function PlatformInvoicesList() {
  const searchParams = useSearchParams();
  const [invoices, setInvoices] = useState<ApiCompanyPlatformInvoice[] | null>(null);
  const [onlinePaymentEnabled, setOnlinePaymentEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(
    () =>
      listCompanyPlatformInvoices()
        .then((result) => {
          setInvoices(result.items);
          setOnlinePaymentEnabled(result.onlinePaymentEnabled);
          setError(null);
        })
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : "Unable to load invoices.");
        }),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const paymentResult = searchParams.get("payment");
  useEffect(() => {
    if (paymentResult === "success") {
      // The webhook usually lands within seconds of the redirect.
      toast.success(
        "Payment submitted",
        "We are confirming it with Bachs. The invoice updates shortly.",
      );
      const timer = window.setTimeout(() => void load(), 5000);
      return () => window.clearTimeout(timer);
    }
    if (paymentResult === "cancelled") {
      toast.info("Payment cancelled", "No charge was made.");
    }
  }, [paymentResult, load]);

  async function onPay(invoice: ApiCompanyPlatformInvoice) {
    setBusyId(invoice.id);
    try {
      const { checkoutUrl } = await startPlatformInvoiceCheckout(invoice.id);
      window.location.assign(checkoutUrl);
    } catch (err) {
      toast.error(
        "Could not start payment",
        err instanceof Error ? err.message : "Please try again.",
      );
      setBusyId(null);
    }
  }

  async function onDownload(invoice: ApiCompanyPlatformInvoice) {
    setBusyId(invoice.id);
    try {
      await downloadCompanyPlatformInvoicePdf(invoice.id, invoice.invoiceNumber);
    } catch (err) {
      toast.error(
        "Download failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="border-t border-border px-6 py-6 sm:px-8">
      <h3 className="text-base font-semibold text-navy">WorkVale Invoices</h3>
      <p className="mt-1 text-sm text-muted">
        Your subscription invoices from WorkVale.
        {onlinePaymentEnabled
          ? " Pay open invoices securely by card or bank transfer through Bachs."
          : " Online payment is not enabled yet; contact WorkVale billing to pay."}
      </p>

      {error ? (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      ) : invoices === null ? (
        <p className="mt-4 text-sm text-muted">Loading invoices…</p>
      ) : invoices.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No invoices yet.</p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-border">
          <DataTable
            caption="WorkVale subscription invoices"
            rows={invoices}
            rowKey={(invoice) => invoice.id}
            density="compact"
            tableClassName="min-w-[640px]"
            columns={[
              {
                id: "invoice",
                header: "Invoice",
                className: "font-medium text-navy",
                cell: (invoice) => invoice.invoiceNumber,
              },
              {
                id: "period",
                header: "Period",
                className: "text-muted",
                cell: (invoice) =>
                  invoice.periodLabel ?? invoice.subscriptionPlan ?? "—",
              },
              {
                id: "amount",
                header: "Amount",
                className: "text-navy",
                cell: (invoice) => formatMoney(invoice.amount, invoice.currency),
              },
              {
                id: "due",
                header: "Due",
                className: "text-muted",
                cell: (invoice) =>
                  invoice.status === "paid" && invoice.paidAt
                    ? `Paid ${invoice.paidAt}`
                    : invoice.dueAt,
              },
              {
                id: "status",
                header: "Status",
                cell: (invoice) => (
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${INVOICE_STATUS_STYLES[invoice.status] ?? "bg-surface text-muted"}`}
                  >
                    {invoice.status}
                  </span>
                ),
              },
              {
                id: "actions",
                header: "Actions",
                headerClassName: "text-right",
                cell: (invoice) => (
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={busyId === invoice.id}
                      onClick={() => void onDownload(invoice)}
                      className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
                    >
                      PDF
                    </button>
                    {invoice.payable && onlinePaymentEnabled ? (
                      <button
                        type="button"
                        disabled={busyId === invoice.id}
                        onClick={() => void onPay(invoice)}
                        className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                      >
                        {busyId === invoice.id ? "Opening…" : "Pay now"}
                      </button>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}

export function NotificationPreferencesPanel() {
  const { settings, saveSection } = useCompanySettings();
  const [matrix, setMatrix] = useState<NotificationMatrix>(
    createDefaultNotificationMatrix,
  );
  const [saved, setSaved] = useState<NotificationMatrix>(
    createDefaultNotificationMatrix,
  );
  const [reminders, setReminders] = useState({
    enableAutomatedReminders: true,
    invoiceReminderHour: 8,
    invoiceReminderDaysBeforeDue: 3,
    contractRenewalWindowDays: 30,
  });
  const [savedReminders, setSavedReminders] = useState(reminders);

  useEffect(() => {
    if (settings?.notifications) {
      const next = settings.notifications as NotificationMatrix;
      setMatrix(next);
      setSaved(next);
    }
    const rawReminders = (
      settings as { reminders?: Partial<typeof reminders> } | null
    )?.reminders;
    if (rawReminders) {
      const nextReminders = {
        enableAutomatedReminders:
          rawReminders.enableAutomatedReminders !== false,
        invoiceReminderHour:
          typeof rawReminders.invoiceReminderHour === "number"
            ? rawReminders.invoiceReminderHour
            : 8,
        invoiceReminderDaysBeforeDue:
          typeof rawReminders.invoiceReminderDaysBeforeDue === "number"
            ? rawReminders.invoiceReminderDaysBeforeDue
            : 3,
        contractRenewalWindowDays:
          typeof rawReminders.contractRenewalWindowDays === "number"
            ? rawReminders.contractRenewalWindowDays
            : 30,
      };
      setReminders(nextReminders);
      setSavedReminders(nextReminders);
    }
  }, [settings]);

  function toggle(
    category: (typeof notificationCategories)[number],
    channel: (typeof notificationChannels)[number],
  ) {
    setMatrix((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [channel]: !prev[category][channel],
      },
    }));
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Notification Preferences"
        description="Control which notifications your company receives and how important workspace activities are communicated."
      />
      <SettingsPanelBody>
        <NoteBanner>
          Enable or disable notifications by category and channel. WhatsApp
          applies when the channel is connected under Integrations.
        </NoteBanner>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="min-w-[720px] w-full text-left text-sm">
            <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Category</th>
                {notificationChannels.map((channel) => (
                  <th key={channel} className="px-4 py-3 font-medium">
                    {channel.replace(" Notifications", "")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {notificationCategories.map((category) => (
                <tr key={category} className="border-t border-border">
                  <td className="px-4 py-3 font-medium text-navy">{category}</td>
                  {notificationChannels.map((channel) => (
                    <td key={channel} className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={matrix[category][channel]}
                        onChange={() => toggle(category, channel)}
                        className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                        aria-label={`${category} via ${channel}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border pt-6">
          <h3 className="text-sm font-semibold text-navy">
            Automated Reminders & Schedule
          </h3>
          <p className="mt-1 text-xs text-muted">
            Controls when daily client invoice overdue checks and contract
            renewal sweeps run for your company (UTC hour 0–23).
          </p>
          <div className="mt-4 space-y-4">
            <ToggleRow
              label="Enable automated daily billing & contract sweeps"
              description="Automatically mark past-due client invoices as overdue and flag upcoming contract renewals."
              checked={reminders.enableAutomatedReminders}
              onChange={(checked) =>
                setReminders((prev) => ({
                  ...prev,
                  enableAutomatedReminders: checked,
                }))
              }
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy">
                  Daily send / check hour (UTC, 0–23)
                </span>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={reminders.invoiceReminderHour}
                  onChange={(e) =>
                    setReminders((prev) => ({
                      ...prev,
                      invoiceReminderHour: Math.min(
                        23,
                        Math.max(0, Number(e.target.value) || 0),
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy">
                  Invoice reminder lead (days)
                </span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={reminders.invoiceReminderDaysBeforeDue}
                  onChange={(e) =>
                    setReminders((prev) => ({
                      ...prev,
                      invoiceReminderDaysBeforeDue: Math.min(
                        30,
                        Math.max(0, Number(e.target.value) || 0),
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy">
                  Contract renewal window (days)
                </span>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={reminders.contractRenewalWindowDays}
                  onChange={(e) =>
                    setReminders((prev) => ({
                      ...prev,
                      contractRenewalWindowDays: Math.min(
                        90,
                        Math.max(1, Number(e.target.value) || 1),
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:bg-white"
                />
              </label>
            </div>
          </div>
        </div>
      </SettingsPanelBody>
      <SettingsActions
        onSave={() => {
          void Promise.all([
            saveSection("notifications", matrix),
            saveSection("reminders", reminders),
          ])
            .then(() => {
              setSaved(matrix);
              setSavedReminders(reminders);
              toast.success(
                "Notification preferences saved",
                "Category and channel delivery rules updated.",
              );
            })
            .catch((error: unknown) => {
              toast.error(
                "Unable to save",
                error instanceof Error ? error.message : "Please try again.",
              );
            });
        }}
        onCancel={() => {
          setMatrix(saved);
          setReminders(savedReminders);
        }}
      />
    </section>
  );
}
