"use client";

import { useEffect, useMemo, useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  NoteBanner,
  SettingsActions,
  SettingsPanelBody,
  SettingsPanelHeader,
  ToggleRow,
} from "@/components/settings/settings-ui";
import {
  updateOrganisationEnabledModules,
  type ApiOrganisationEntitlement,
} from "@/lib/api";
import { toast } from "@/lib/toast";

function planModuleIds(entitlement: ApiOrganisationEntitlement | null) {
  return new Set(entitlement?.planModules ?? []);
}

function draftEnabledFromEntitlement(
  entitlement: ApiOrganisationEntitlement | null,
) {
  if (!entitlement) return [] as string[];
  const plan = planModuleIds(entitlement);
  return entitlement.catalog
    .filter(
      (module) => module.planGated && plan.has(module.id) && module.enabled,
    )
    .map((module) => module.id);
}

export function WorkspaceModulesPanel() {
  const { session, applyEntitlement } = useCompanySession();
  const entitlement = session?.entitlement ?? null;
  const [draft, setDraft] = useState<string[]>(() =>
    draftEnabledFromEntitlement(entitlement),
  );
  const [saved, setSaved] = useState<string[]>(() =>
    draftEnabledFromEntitlement(entitlement),
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const next = draftEnabledFromEntitlement(entitlement);
    setDraft(next);
    setSaved(next);
  }, [entitlement]);

  const planIds = useMemo(() => planModuleIds(entitlement), [entitlement]);
  const alwaysOn = useMemo(
    () => entitlement?.catalog.filter((module) => !module.planGated) ?? [],
    [entitlement],
  );
  const gated = useMemo(
    () => entitlement?.catalog.filter((module) => module.planGated) ?? [],
    [entitlement],
  );

  const dirty =
    draft.length !== saved.length ||
    draft.some((id) => !saved.includes(id)) ||
    saved.some((id) => !draft.includes(id));

  const locked = Boolean(entitlement?.gatedModulesLocked);
  const planLabel = entitlement?.planSlug
    ? entitlement.planSlug.replaceAll("_", " ")
    : "your plan";

  function toggle(moduleId: string, on: boolean) {
    if (locked || !planIds.has(moduleId)) return;
    setDraft((prev) => {
      if (on) {
        return prev.includes(moduleId) ? prev : [...prev, moduleId];
      }
      return prev.filter((id) => id !== moduleId);
    });
  }

  async function onSave() {
    setBusy(true);
    try {
      const next = await updateOrganisationEnabledModules(draft);
      applyEntitlement(next);
      const enabled = draftEnabledFromEntitlement(next);
      setDraft(enabled);
      setSaved(enabled);
      toast.success(
        "Workspace modules updated",
        "Navigation and access now match the modules you left on.",
      );
    } catch (error) {
      toast.error(
        "Unable to save modules",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  function onCancel() {
    setDraft(saved);
  }

  if (!entitlement) {
    return (
      <section className="overflow-hidden rounded-2xl border border-border bg-white px-6 py-12 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <p className="text-sm text-muted">Loading workspace modules…</p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Workspace modules"
        description={`Turn off modules included in ${planLabel} that your team does not need. You cannot enable modules outside the plan.`}
      />
      <SettingsPanelBody>
        {locked ? (
          <NoteBanner>
            Plan modules are paused while the subscription is inactive. Restore
            billing to change which modules are available.
          </NoteBanner>
        ) : null}

        <div>
          <p className="text-sm font-semibold text-navy">Always available</p>
          <p className="mt-1 text-xs text-muted">
            Included with every WorkVale workspace.
          </p>
          <div className="mt-3 space-y-2">
            {alwaysOn.map((module) => (
              <ToggleRow
                key={module.id}
                label={module.label}
                description={module.description}
                checked
                disabled
                onChange={() => undefined}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-navy">Plan modules</p>
          <p className="mt-1 text-xs text-muted">
            Toggle modules on your subscription. Modules not on the plan stay
            locked until you upgrade.
          </p>
          <div className="mt-3 space-y-2">
            {gated.map((module) => {
              const onPlan = planIds.has(module.id);
              const checked = onPlan ? draft.includes(module.id) : false;
              const description = !onPlan
                ? `${module.description} Not included in ${planLabel}.`
                : module.description;

              return (
                <ToggleRow
                  key={module.id}
                  label={
                    onPlan
                      ? module.label
                      : `${module.label} (upgrade)`
                  }
                  description={description}
                  checked={checked}
                  disabled={!onPlan || locked}
                  onChange={(value) => toggle(module.id, value)}
                />
              );
            })}
          </div>
        </div>
      </SettingsPanelBody>
      {dirty && !locked ? (
        <SettingsActions
          busy={busy}
          onSave={() => void onSave()}
          onCancel={onCancel}
        />
      ) : null}
    </section>
  );
}
