"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import {
  NotificationPreferencesPanel,
  RolesPermissionsPanel,
  SecuritySettingsPanel,
  SubscriptionBillingPanel,
} from "@/components/settings/access-account-panels";
import { WorkspaceModulesPanel } from "@/components/settings/workspace-modules-panel";
import {
  CompanyBrandingPanel,
  CompanyInformationPanel,
  RegionalPreferencesPanel,
} from "@/components/settings/general-panels";
import { AccountSecurityPanel } from "@/components/settings/account-security-panel";
import { MyProfilePanel } from "@/components/settings/my-profile-panel";
import { CompanyVerificationPanel } from "@/components/settings/company-verification-panel";
import {
  AttendanceSettingsPanel,
  BillingSettingsPanel,
  EmployeeSettingsPanel,
  LeaveSettingsPanel,
  PayrollSettingsPanel,
} from "@/components/settings/workspace-panels";
import {
  canOpenSettingsSection,
  isSettingsSectionId,
  settingsSectionLabel,
  visibleSettingsNavGroups,
  type SettingsSectionId,
} from "@/lib/company-settings";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  CompanySettingsProvider,
  useCompanySettings,
} from "@/components/settings/company-settings-context";

/** Sections that load their own data and do not need /organisations/me/settings. */
const SELF_LOADED_SECTIONS = new Set<SettingsSectionId>([
  "my-profile",
  "account-security",
  "workspace-modules",
  "payroll-settings",
  "billing-settings",
  "company-verification",
]);

function SettingsContent({
  section,
  onSectionChange,
}: {
  section: SettingsSectionId;
  onSectionChange: (id: SettingsSectionId) => void;
}) {
  const { can } = useCompanySession();
  const { settings, loading, error, reload } = useCompanySettings();
  const groups = visibleSettingsNavGroups(can);
  const needsCompanySettings = !SELF_LOADED_SECTIONS.has(section);
  return (
    <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="h-fit rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
        <nav aria-label="Company settings" className="space-y-5">
          {groups.map((group) => (
            <div key={group.id}>
              <p className="px-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
                {group.label}
              </p>
              <ul className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const active = section === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSectionChange(item.id)}
                        className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                          active
                            ? "bg-primary text-white"
                            : "text-navy hover:bg-surface"
                        }`}
                      >
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        {needsCompanySettings && loading ? (
          <div className="rounded-2xl border border-border bg-white p-8 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="h-5 w-48 animate-pulse rounded bg-surface" />
            <div className="mt-3 h-4 w-72 animate-pulse rounded bg-surface" />
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="h-11 animate-pulse rounded-xl bg-surface" />
              <div className="h-11 animate-pulse rounded-xl bg-surface" />
              <div className="h-11 animate-pulse rounded-xl bg-surface" />
              <div className="h-11 animate-pulse rounded-xl bg-surface" />
            </div>
          </div>
        ) : needsCompanySettings && (error || !settings) ? (
          <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <h2 className="text-base font-semibold text-navy">
              Unable to load company settings
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              {error ?? "Settings could not be loaded right now."}
            </p>
            <button
              type="button"
              onClick={() => void reload()}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {section === "company-information" ? (
              <CompanyInformationPanel />
            ) : null}
            {section === "company-branding" ? <CompanyBrandingPanel /> : null}
            {section === "regional-preferences" ? (
              <RegionalPreferencesPanel />
            ) : null}
            {section === "employee-settings" ? <EmployeeSettingsPanel /> : null}
            {section === "attendance-settings" ? (
              <AttendanceSettingsPanel />
            ) : null}
            {section === "leave-settings" ? <LeaveSettingsPanel /> : null}
            {section === "payroll-settings" ? <PayrollSettingsPanel /> : null}
            {section === "billing-settings" ? <BillingSettingsPanel /> : null}
            {section === "roles-permissions" ? (
              <RolesPermissionsPanel />
            ) : null}
            {section === "security-settings" ? (
              <SecuritySettingsPanel />
            ) : null}
            {section === "my-profile" ? <MyProfilePanel /> : null}
            {section === "account-security" ? <AccountSecurityPanel /> : null}
            {section === "company-verification" ? (
              <CompanyVerificationPanel />
            ) : null}
            {section === "subscription-billing" ? (
              <SubscriptionBillingPanel />
            ) : null}
            {section === "workspace-modules" ? (
              <WorkspaceModulesPanel />
            ) : null}
            {section === "notification-preferences" ? (
              <NotificationPreferencesPanel />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function CompanySettingsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openSidebar } = useDashboardShell();
  const { can, loading } = useCompanySession();
  const param = searchParams.get("section");
  const fallback: SettingsSectionId = canOpenSettingsSection(
    "company-information",
    can,
  )
    ? "company-information"
    : "my-profile";
  const requested =
    param && isSettingsSectionId(param) && canOpenSettingsSection(param, can)
      ? param
      : null;
  const [selectedSection, setSelectedSection] = useState<SettingsSectionId>(
    requested ?? fallback,
  );
  const section: SettingsSectionId =
    requested ??
    (!loading && !canOpenSettingsSection(selectedSection, can)
      ? fallback
      : selectedSection);

  function onSectionChange(id: SettingsSectionId) {
    setSelectedSection(id);
    router.replace(`/company-settings?section=${id}`, { scroll: false });
  }

  return (
    <>
      <Topbar
        breadcrumb={`Administration / Company Settings / ${settingsSectionLabel(section)}`}
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Company Settings
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Configure your company profile, workspace rules, access controls,
            and account preferences.
          </p>
        </div>

        <CompanySettingsProvider>
          <SettingsContent section={section} onSectionChange={onSectionChange} />
        </CompanySettingsProvider>
      </div>
    </>
  );
}

export function CompanySettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="px-6 py-10 text-sm text-muted lg:px-8">
          Loading company settings…
        </div>
      }
    >
      <CompanySettingsInner />
    </Suspense>
  );
}
