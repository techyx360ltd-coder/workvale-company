"use client";

import { useEffect, useMemo, useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  demoIntegrations,
  integrationCategoryOptions,
  integrationStatusOptions,
  type IntegrationCategory,
  type IntegrationRecord,
  type IntegrationStatus,
} from "@/lib/demo-integrations";
import { organisationLabel } from "@/lib/company-session";
import { toast } from "@/lib/toast";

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
  const [integrations, setIntegrations] = useState(demoIntegrations);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<IntegrationCategory | "all">("all");
  const [status, setStatus] = useState<IntegrationStatus | "all">("all");
  const [selectedId, setSelectedId] = useState(demoIntegrations[0]?.id ?? "");

  const selected = useMemo(
    () => integrations.find((item) => item.id === selectedId) ?? null,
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
      total: integrations.length,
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

  useEffect(() => {
    if (!selectedId && integrations[0]) {
      setSelectedId(integrations[0].id);
    }
  }, [integrations, selectedId]);

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setStatus("all");
  }

  function connectIntegration(item: IntegrationRecord) {
    if (item.status === "Coming soon") {
      toast.info(
        "Coming soon",
        `${item.name} will be available in a later release.`,
      );
      return;
    }
    setIntegrations((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? {
              ...row,
              status: "Connected",
              lastSync: "Just now",
            }
          : row,
      ),
    );
    setSelectedId(item.id);
    toast.success("Integration connected", `${item.name} is ready to configure.`);
  }

  function disconnectIntegration(item: IntegrationRecord) {
    setIntegrations((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? {
              ...row,
              status: "Not connected",
              lastSync: null,
            }
          : row,
      ),
    );
    toast.success("Integration disconnected", `${item.name} was disconnected.`);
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

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-navy">
                Integration catalogue
              </h2>
              <p className="mt-1 text-sm text-muted">
                Browse providers by category and manage connection status.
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
              <div className="grid gap-3 md:grid-cols-2">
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

            {filtered.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h3 className="text-lg font-semibold text-navy">
                  No integrations match your filters.
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  Try another search or clear the filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                {filtered.map((item) => {
                  const active = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-primary bg-primary-soft/35 shadow-[0_8px_24px_rgba(8,187,30,0.08)]"
                          : "border-border bg-white hover:bg-surface/60"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                          style={{ backgroundColor: item.accent }}
                        >
                          {item.initials}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-navy">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-xs text-muted">
                                {item.provider} · {item.category}
                              </p>
                            </div>
                            <StatusPill status={item.status} />
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm text-muted">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="h-fit overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
            {selected ? (
              <>
                <div className="border-b border-border px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                      style={{ backgroundColor: selected.accent }}
                    >
                      {selected.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-semibold text-navy">
                            {selected.name}
                          </h2>
                          <p className="mt-0.5 text-sm text-muted">
                            {selected.provider}
                          </p>
                        </div>
                        <StatusPill status={selected.status} />
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        {selected.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-5 px-5 py-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoTile label="Category" value={selected.category} />
                    <InfoTile
                      label="Last sync"
                      value={selected.lastSync ?? "Not synced yet"}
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
                      This provider is on the roadmap. You can request early
                      access from Help & Support.
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
                  {selected.status === "Connected" ||
                  selected.status === "Needs attention" ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          toast.info(
                            "Configure integration",
                            `${selected.name} settings will open next.`,
                          )
                        }
                        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                      >
                        Configure
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toast.info(
                            "Test connection",
                            `A connection test for ${selected.name} will run next.`,
                          )
                        }
                        className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                      >
                        Test connection
                      </button>
                      <button
                        type="button"
                        onClick={() => disconnectIntegration(selected)}
                        className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee]"
                      >
                        Disconnect
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => connectIntegration(selected)}
                      className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                    >
                      {selected.status === "Coming soon"
                        ? "Notify me"
                        : "Connect"}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="px-5 py-16 text-center">
                <h3 className="text-lg font-semibold text-navy">
                  No integration selected
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                  Choose an integration to view details and manage its
                  connection.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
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
