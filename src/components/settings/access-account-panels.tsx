"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
import { useCompanySettings } from "@/components/settings/company-settings-context";
import {
  createDefaultNotificationMatrix,
  defaultRoles,
  defaultSecuritySettings,
  defaultSubscriptionBilling,
  notificationCategories,
  notificationChannels,
  passwordRequirementOptions,
  sessionTimeoutOptions,
  type NotificationMatrix,
} from "@/lib/company-settings";
import { toast } from "@/lib/toast";

function formatUsage(used: number, allowance: number) {
  if (!allowance || allowance <= 0) return `${used} / Unlimited`;
  return `${used} / ${allowance}`;
}

export function RolesPermissionsPanel() {
  const router = useRouter();
  const { settings } = useCompanySettings();
  const roles = settings?.roles?.length ? settings.roles : defaultRoles;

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
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultSecuritySettings);
  const [saved, setSaved] = useState(defaultSecuritySettings);

  useEffect(() => {
    if (!settings) return;
    const next = settings.security as typeof defaultSecuritySettings;
    setForm(next);
    setSaved(next);
  }, [settings]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Security Settings"
        description="Protect your company workspace and manage security preferences."
      />
      <SettingsPanelBody>
        <div className="space-y-3">
          <ToggleRow
            label="Two-Factor Authentication"
            description="Require a second factor for company staff logins."
            checked={form.twoFactorEnabled}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, twoFactorEnabled: v }))
            }
          />
          <ToggleRow
            label="Account Access Restrictions"
            description="Restrict sign-in from unfamiliar devices until verified."
            checked={form.restrictUnknownDevices}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, restrictUnknownDevices: v }))
            }
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSelect
            label="Password Requirements"
            value={form.passwordRequirements}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, passwordRequirements: v }))
            }
            options={passwordRequirementOptions}
          />
          <FieldSelect
            label="Session Timeout"
            value={form.sessionTimeout}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, sessionTimeout: v }))
            }
            options={sessionTimeoutOptions}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <StatDisplay label="Login Activity" value={form.loginActivitySummary} />
          <StatDisplay label="Active Sessions" value={form.activeSessionsCount} />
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
            toast.info("Login History", "Login history view will open next.")
          }
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          View Login History
        </button>
        <button
          type="button"
          onClick={() =>
            toast.success(
              "Sessions signed out",
              "All other active sessions have been ended.",
            )
          }
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Sign Out All Other Sessions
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
  const data = settings?.subscription ?? defaultSubscriptionBilling;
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
        <button
          type="button"
          onClick={() =>
            toast.info("View Invoices", "Platform invoices will open next.")
          }
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          View Invoices
        </button>
        <button
          type="button"
          onClick={() =>
            toast.info(
              "Update Payment Method",
              "Payment method management will open next.",
            )
          }
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Update Payment Method
        </button>
      </div>
    </section>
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

  useEffect(() => {
    if (!settings?.notifications) return;
    const next = settings.notifications as NotificationMatrix;
    setMatrix(next);
    setSaved(next);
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
      </SettingsPanelBody>
      <SettingsActions
        onSave={() => {
          void saveSection("notifications", matrix)
            .then(() => {
              setSaved(matrix);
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
        onCancel={() => setMatrix(saved)}
      />
    </section>
  );
}
