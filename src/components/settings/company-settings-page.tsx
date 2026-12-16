"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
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
import { MyProfilePanel } from "@/components/settings/my-profile-panel";
import {
  AttendanceSettingsPanel,
  BillingSettingsPanel,
  EmployeeSettingsPanel,
  LeaveSettingsPanel,
  PayrollSettingsPanel,
} from "@/components/settings/workspace-panels";
import {
  isSettingsSectionId,
  settingsNavGroups,
  settingsSectionLabel,
  type SettingsSectionId,
} from "@/lib/company-settings";
import { CompanySettingsProvider } from "@/components/settings/company-settings-context";

function SettingsContent({
  section,
  onSectionChange,
}: {
  section: SettingsSectionId;
  onSectionChange: (id: SettingsSectionId) => void;
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="h-fit rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
        <nav aria-label="Company settings" className="space-y-5">
          {settingsNavGroups.map((group) => (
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
        {section === "company-information" ? <CompanyInformationPanel /> : null}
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
        {section === "roles-permissions" ? <RolesPermissionsPanel /> : null}
        {section === "security-settings" ? <SecuritySettingsPanel /> : null}
        {section === "my-profile" ? <MyProfilePanel /> : null}
        {section === "subscription-billing" ? (
          <SubscriptionBillingPanel />
        ) : null}
        {section === "workspace-modules" ? <WorkspaceModulesPanel /> : null}
        {section === "notification-preferences" ? (
          <NotificationPreferencesPanel />
        ) : null}
      </div>
    </div>
  );
}

function CompanySettingsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openSidebar } = useDashboardShell();
  const param = searchParams.get("section");
  const initial: SettingsSectionId =
    param && isSettingsSectionId(param) ? param : "company-information";
  const [section, setSection] = useState<SettingsSectionId>(initial);

  useEffect(() => {
    if (param && isSettingsSectionId(param) && param !== section) {
      setSection(param);
    }
  }, [param, section]);

  function onSectionChange(id: SettingsSectionId) {
    setSection(id);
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
