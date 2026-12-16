"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { CsvImportWizard } from "@/components/administration/csv-import-wizard";
import { DeveloperAccessWizard } from "@/components/administration/developer-access-wizard";
import { GoogleSheetsImportWizard } from "@/components/administration/google-sheets-import-wizard";
import {
  listCompanyIntegrations,
  updateCompanyIntegrationConnection,
  type ApiCompanyIntegration,
} from "@/lib/api";
import {
  formatIntegrationLastSync,
  integrationCategoryOptions,
  integrationStatusOptions,
  type IntegrationCategory,
  type IntegrationRecord,
  type IntegrationStatus,
} from "@/lib/demo-integrations";
import { resolveIntegrationLogoSrc } from "@/lib/integration-logos";
import { organisationLabel } from "@/lib/company-session";
import { integrationsAccess } from "@/lib/module-access";
import { toast } from "@/lib/toast";

const CSV_IMPORT_SLUG = "excel-csv-import";
const GOOGLE_SHEETS_SLUG = "google-sheets";
const DEVELOPER_SLUG = "generic-api-webhooks";

function isCsvImport(item: IntegrationRecord) {
  if (item.slug === GOOGLE_SHEETS_SLUG) return false;
  if (item.config?.providerType === "google_sheets") return false;
  return (
    item.slug === CSV_IMPORT_SLUG ||
    item.config?.providerType === "csv" ||
    (item.config?.kind === "data_import" && !item.config?.providerType)
  );
}

function isGoogleSheets(item: IntegrationRecord) {
  return (
    item.slug === GOOGLE_SHEETS_SLUG ||
    item.config?.providerType === "google_sheets"
  );
}

function isDeveloperAccess(item: IntegrationRecord) {
  return (
    item.slug === DEVELOPER_SLUG ||
    item.config?.providerType === "api"
  );
}

function mapApiIntegration(row: ApiCompanyIntegration): IntegrationRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    provider: row.provider,
    category: row.category,
    description: row.description,
    status: row.status,
    lastSync: formatIntegrationLastSync(row.lastSyncAt),
    lastSyncAt: row.lastSyncAt,
    accent: row.accent,
    initials: row.initials,
    logoKey: row.logoKey,
    logoUrl: row.logoUrl,
    features: row.features ?? [],
    config: row.config,
  };
}

function StatusPill({ status }: { status: IntegrationStatus }) {
  const styles: Record<IntegrationStatus, string> = {
    Connected: "bg-primary-soft text-primary",
    "Not connected": "bg-surface text-muted",
    "Needs attention": "bg-[#fff4e5] text-warning",
    "Coming soon": "bg-[#eef2ff] text-[#2857FF]",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function IntegrationsPage() {
  const { openSidebar } = useDashboardShell();
  const { session } = useCompanySession();
  const companyName = organisationLabel(session?.organisation ?? null);
  const access = useMemo(
    () => integrationsAccess(session?.entitlement ?? null),
    [session?.entitlement],
  );
  const [integrations, setIntegrations] = useState<IntegrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<IntegrationCategory | "all">("all");
  const [status, setStatus] = useState<IntegrationStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [sheetsOpen, setSheetsOpen] = useState(false);
  const [developerOpen, setDeveloperOpen] = useState(false);

  const loadIntegrations = useCallback(async () => {
    const rows = await listCompanyIntegrations();
    setIntegrations(rows.map(mapApiIntegration));
  }, []);

  useEffect(() => {
    if (access.locked) {
      setLoading(false);
      setIntegrations([]);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        await loadIntegrations();
      } catch (error) {
        if (cancelled) return;
        toast.error(
          "Unable to load integrations",
          error instanceof Error ? error.message : "Please try again.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [access.locked, loadIntegrations]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("sheets") !== "connected") return;
    toast.success("Google connected", "Pick a spreadsheet to import.");
    const match = integrations.find((item) => isGoogleSheets(item));
    if (match) {
      setSelectedId(match.id);
      setSheetsOpen(true);
    }
    params.delete("sheets");
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
    window.history.replaceState({}, "", next);
  }, [integrations]);

  const selected = useMemo(
    () =>
      selectedId
        ? (integrations.find((item) => item.id === selectedId) ?? null)
        : null,
    [integrations, selectedId],
  );

  const stats = useMemo(() => {
    const connected = integrations.filter(
      (item) => item.status === "Connected",
    ).length;
    const attention = integrations.filter(
      (item) => item.status === "Needs attention",
    ).length;
    const available = integrations.filter(
      (item) => item.status !== "Coming soon",
    ).length;
    const comingSoon = integrations.filter(
      (item) => item.status === "Coming soon",
    ).length;
    return {
      connected,
      attention,
      available,
      comingSoon,
    };
  }, [integrations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return integrations.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (status !== "all" && item.status !== status) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.provider.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [integrations, search, category, status]);

  const hasActiveFilters =
    Boolean(search.trim()) || category !== "all" || status !== "all";

  function openDrawer(id: string) {
    setDrawerClosing(false);
    setSelectedId(id);
  }

  function closeDrawer() {
    if (!selectedId || drawerClosing) return;
    setDrawerClosing(true);
  }

  useEffect(() => {
    if (!selectedId) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeDrawer();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- closeDrawer reads current selectedId/drawerClosing
  }, [selectedId, drawerClosing]);

  useEffect(() => {
    if (!drawerClosing) return;
    const timer = window.setTimeout(() => {
      setSelectedId(null);
      setDrawerClosing(false);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [drawerClosing]);

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setStatus("all");
  }

  async function connectIntegration(item: IntegrationRecord) {
    if (item.status === "Coming soon") {
      toast.info(
        "Coming soon",
        `${item.name} will be available in a later release.`,
      );
      return;
    }
    setBusy(true);
    try {
      const next = mapApiIntegration(
        await updateCompanyIntegrationConnection(item.id, {
          status: "connected",
        }),
      );
      setIntegrations((prev) =>
        prev.map((row) => (row.id === item.id ? next : row)),
      );
      setSelectedId(item.id);
      toast.success(
        "Integration connected",
        `${item.name} is ready to configure.`,
      );
    } catch (error) {
      toast.error(
        "Unable to connect",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disconnectIntegration(item: IntegrationRecord) {
    setBusy(true);
    try {
      const next = mapApiIntegration(
        await updateCompanyIntegrationConnection(item.id, {
          status: "disconnected",
        }),
      );
      setIntegrations((prev) =>
        prev.map((row) => (row.id === item.id ? next : row)),
      );
      toast.success(
        "Integration disconnected",
        `${item.name} was disconnected.`,
      );
    } catch (error) {
      toast.error(
        "Unable to disconnect",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (access.locked) {
    const lockedTitle =
      access.lockedReason === "subscription"
        ? "Integrations are paused"
        : "Integrations are not on your plan";
    const lockedBody =
      access.lockedReason === "subscription"
        ? "Your subscription needs attention before connectors and developer tools can be used. Review billing or contact your platform admin."
        : "CSV import, Google Sheets, and API keys are available on plans that include Integrations or Developer API. Upgrade or ask your platform admin to enable them.";

    return (
      <>
        <Topbar
          breadcrumb="Administration / Integrations"
          onOpenSidebar={openSidebar}
        />
        <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Integrations
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Connect messaging, payments, attendance, and developer tools to
              your {companyName} workspace.
            </p>
          </div>

          <section className="overflow-hidden rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:px-10">
            <h2 className="text-lg font-semibold text-navy">{lockedTitle}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
              {lockedBody}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/company-settings?section=subscription-billing"
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                View subscription
              </Link>
              <Link
                href="/help-support"
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Help &amp; Support
              </Link>
            </div>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar
        breadcrumb="Administration / Integrations"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Integrations
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Connect messaging, payments, attendance, and developer tools to
              your {companyName} workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              toast.info(
                "Request integration",
                "Tell us which provider you need next from Help & Support.",
              )
            }
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Request integration
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Connected"
            value={stats.connected}
            hint="Live in this workspace"
            hintTone="success"
          />
          <StatCard
            label="Needs attention"
            value={stats.attention}
            hint="Reconnect or update credentials"
            hintTone={stats.attention > 0 ? "warning" : "muted"}
          />
          <StatCard
            label="Available"
            value={stats.available}
            hint="Ready to connect"
          />
          <StatCard
            label="Coming soon"
            value={stats.comingSoon}
            hint="On the roadmap"
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-navy">
              Integration catalogue
            </h2>
            <p className="mt-1 text-sm text-muted">
              Browse providers by category and open one to manage its
              connection.
            </p>
          </div>

          <div className="space-y-4 border-b border-border px-5 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <label className="relative min-w-0 flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, provider or category"
                  className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-primary hover:underline xl:shrink-0"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-2">
              <CustomSelect
                label="Category"
                value={category}
                onChange={(value) =>
                  setCategory(value as IntegrationCategory | "all")
                }
                options={[
                  { value: "all", label: "All categories" },
                  ...integrationCategoryOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Status"
                value={status}
                onChange={(value) =>
                  setStatus(value as IntegrationStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  ...integrationStatusOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="px-6 py-16 text-center text-sm text-muted">
              Loading integrations…
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <h3 className="text-lg font-semibold text-navy">
                {integrations.length === 0
                  ? "No integrations on your plan yet"
                  : "No integrations match your filters."}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {integrations.length === 0
                  ? access.developer && !access.integrations
                    ? "Developer API is enabled, but no connectors are published for this workspace yet."
                    : "Ask your platform admin to publish connectors, or upgrade to a plan that includes them."
                  : "Try another search or clear the filters."}
              </p>
              {integrations.length > 0 ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Clear filters
                </button>
              ) : (
                <Link
                  href="/company-settings?section=subscription-billing"
                  className="mt-5 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  View subscription
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDrawer(item.id)}
                    className={`flex h-full flex-col rounded-2xl border p-4 text-left transition ${
                      active && !drawerClosing
                        ? "border-primary bg-primary-soft/35 shadow-[0_8px_24px_rgba(8,187,30,0.08)]"
                        : "border-border bg-white hover:border-primary/40 hover:bg-surface/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <IntegrationMark item={item} size="md" />
                      <StatusPill status={item.status} />
                    </div>
                    <p className="mt-3 font-semibold text-navy">{item.name}</p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close integration details"
            className={`absolute inset-0 bg-navy/40 ${
              drawerClosing
                ? "animate-drawer-backdrop-out"
                : "animate-drawer-backdrop-in"
            }`}
            onClick={closeDrawer}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="integration-drawer-title"
            className={`relative flex h-full w-full max-w-md flex-col bg-white shadow-[-12px_0_40px_rgba(5,28,61,0.12)] ${
              drawerClosing
                ? "animate-drawer-out-right"
                : "animate-drawer-in-right"
            }`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div className="flex min-w-0 items-start gap-3">
                <IntegrationMark item={selected} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="integration-drawer-title"
                      className="text-lg font-semibold text-navy"
                    >
                      {selected.name}
                    </h2>
                    <StatusPill status={selected.status} />
                  </div>
                  <p className="mt-0.5 text-sm text-muted">{selected.provider}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition hover:bg-surface hover:text-navy"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M5 5l10 10M15 5 5 15"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <p className="text-sm text-muted">{selected.description}</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoTile label="Category" value={selected.category} />
                <InfoTile
                  label="Last sync"
                  value={
                    formatIntegrationLastSync(
                      selected.lastSyncAt,
                      selected.lastSync,
                    ) ?? "Not synced yet"
                  }
                />
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-navy">
                  Capabilities
                </p>
                <ul className="space-y-2">
                  {selected.features.map((feature) => (
                    <li
                      key={feature}
                      className="rounded-xl border border-border bg-surface/50 px-3 py-2.5 text-sm text-navy"
                    >
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              {selected.status === "Needs attention" ? (
                <div className="rounded-xl border border-[#ffd9a8] bg-[#fff4e5] px-4 py-3 text-sm text-warning">
                  Credentials or webhook delivery need review before this
                  integration is fully reliable.
                </div>
              ) : null}

              {selected.status === "Coming soon" ? (
                <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
                  This provider is on the roadmap. You can request early access
                  from Help & Support.
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
              {isCsvImport(selected) &&
              selected.status !== "Coming soon" ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      void (async () => {
                        if (selected.status === "Not connected") {
                          await connectIntegration(selected);
                        }
                        setImportOpen(true);
                      })();
                    }}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                  >
                    Import spreadsheet
                  </button>
                  {selected.status === "Connected" ||
                  selected.status === "Needs attention" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void disconnectIntegration(selected)}
                      className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
                    >
                      Disconnect
                    </button>
                  ) : null}
                </>
              ) : isGoogleSheets(selected) &&
                selected.status !== "Coming soon" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setSheetsOpen(true)}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                >
                  Import from Sheets
                </button>
              ) : isDeveloperAccess(selected) &&
                selected.status !== "Coming soon" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    void (async () => {
                      if (selected.status === "Not connected") {
                        await connectIntegration(selected);
                      }
                      setDeveloperOpen(true);
                    })();
                  }}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                >
                  Manage keys & webhooks
                </button>
              ) : selected.status === "Connected" ||
                selected.status === "Needs attention" ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      toast.info(
                        "Configure integration",
                        `${selected.name} settings will open next.`,
                      )
                    }
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                  >
                    Configure
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      toast.info(
                        "Test connection",
                        `A connection test for ${selected.name} will run next.`,
                      )
                    }
                    className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                  >
                    Test connection
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void disconnectIntegration(selected)}
                    className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
                  >
                    Disconnect
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void connectIntegration(selected)}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                >
                  {selected.status === "Coming soon" ? "Notify me" : "Connect"}
                </button>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {importOpen ? (
        <CsvImportWizard
          integrationId={selected?.id}
          onClose={() => setImportOpen(false)}
        />
      ) : null}

      {sheetsOpen ? (
        <GoogleSheetsImportWizard
          integrationId={
            selected && isGoogleSheets(selected)
              ? selected.id
              : integrations.find((item) => isGoogleSheets(item))?.id
          }
          onClose={() => {
            setSheetsOpen(false);
            void loadIntegrations().catch(() => undefined);
          }}
        />
      ) : null}

      {developerOpen ? (
        <DeveloperAccessWizard
          onClose={() => {
            setDeveloperOpen(false);
            void loadIntegrations().catch(() => undefined);
          }}
        />
      ) : null}
    </>
  );
}

function IntegrationMark({
  item,
  size,
}: {
  item: IntegrationRecord;
  size: "md" | "lg";
}) {
  const logoSrc = resolveIntegrationLogoSrc({
    logoUrl: item.logoUrl,
    logoKey: item.logoKey,
  });
  const box =
    size === "lg" ? "h-12 w-12 text-sm" : "h-10 w-10 text-xs";

  if (logoSrc) {
    return (
      <span
        className={`relative ${box} shrink-0 overflow-hidden rounded-xl border border-border bg-white`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static public brand marks */}
        <img
          src={logoSrc}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </span>
    );
  }

  return (
    <span
      className={`flex ${box} shrink-0 items-center justify-center rounded-xl font-bold tracking-wide text-white`}
      style={{ backgroundColor: item.accent }}
    >
      {item.initials}
    </span>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 px-4 py-3">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-navy">{value}</p>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "danger";
}) {
  const hintClass = {
    muted: "text-muted",
    success: "text-primary",
    warning: "text-warning",
    danger: "text-danger",
  }[hintTone];

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}
