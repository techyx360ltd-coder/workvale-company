"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import { listClients, updateClient } from "@/lib/api";
import { mapClient, toApiClientStatus } from "@/lib/client-map";
import {
  clientQuickTabs,
  type ClientQuickTab,
  type ClientRecord,
  type ClientStatus,
  type ContractStatus,
} from "@/lib/demo-clients";
import { toast } from "@/lib/toast";

function StatusPill({ status }: { status: ClientStatus }) {
  const styles: Record<ClientStatus, string> = {
    Active: "bg-primary-soft text-primary",
    Inactive: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function ContractPill({ status }: { status: ContractStatus }) {
  const styles: Record<ContractStatus, string> = {
    Active: "bg-primary-soft text-primary",
    "Expiring soon": "bg-[#fff4e5] text-warning",
    Ended: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function ClientsPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<ClientQuickTab>("all");
  const [status, setStatus] = useState<ClientStatus | "all">("all");
  const [contractStatus, setContractStatus] = useState<ContractStatus | "all">(
    "all",
  );
  const [industry, setIndustry] = useState("all");
  const [accountManager, setAccountManager] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  async function refresh() {
    const rows = await listClients();
    setClients(rows.map(mapClient));
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load clients",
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

  const industries = useMemo(
    () => Array.from(new Set(clients.map((client) => client.industry))).sort(),
    [clients],
  );

  const managers = useMemo(
    () =>
      Array.from(new Set(clients.map((client) => client.accountManager))).sort(),
    [clients],
  );

  const stats = useMemo(() => {
    const active = clients.filter((client) => client.status === "Active").length;
    const inactive = clients.filter(
      (client) => client.status === "Inactive",
    ).length;
    const expiring = clients.filter(
      (client) => client.contractStatus === "Expiring soon",
    ).length;
    const deployed = clients.reduce(
      (sum, client) => sum + client.activeEmployees,
      0,
    );
    return { total: clients.length, active, inactive, expiring, deployed };
  }, [clients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((client) => {
      if (quickTab === "active" && client.status !== "Active") return false;
      if (quickTab === "inactive" && client.status !== "Inactive") return false;
      if (quickTab === "expiring" && client.contractStatus !== "Expiring soon") {
        return false;
      }
      if (status !== "all" && client.status !== status) return false;
      if (contractStatus !== "all" && client.contractStatus !== contractStatus) {
        return false;
      }
      if (industry !== "all" && client.industry !== industry) return false;
      if (accountManager !== "all" && client.accountManager !== accountManager) {
        return false;
      }
      if (!q) return true;
      return (
        client.name.toLowerCase().includes(q) ||
        client.email.toLowerCase().includes(q) ||
        client.industry.toLowerCase().includes(q) ||
        client.accountManager.toLowerCase().includes(q) ||
        client.city.toLowerCase().includes(q)
      );
    });
  }, [
    clients,
    search,
    quickTab,
    status,
    contractStatus,
    industry,
    accountManager,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    status !== "all" ||
    contractStatus !== "all" ||
    industry !== "all" ||
    accountManager !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, quickTab, status, contractStatus, industry, accountManager, pageSize]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setStatus("all");
    setContractStatus("all");
    setIndustry("all");
    setAccountManager("all");
    setPage(1);
  }

  function openClient(client: ClientRecord) {
    router.push(`/clients/${encodeURIComponent(client.id)}`);
  }

  function exportCsv() {
    const header = [
      "Client",
      "Industry",
      "City",
      "Status",
      "Active employees",
      "Active contracts",
      "Contract status",
      "Account manager",
      "Email",
      "Phone",
    ];
    const lines = filtered.map((row) =>
      [
        row.name,
        row.industry,
        row.city,
        row.status,
        String(row.activeEmployees),
        String(row.activeContracts),
        row.contractStatus,
        row.accountManager,
        row.email,
        row.phone,
      ]
        .map((value) =>
          value.includes(",") || value.includes('"')
            ? `"${value.replaceAll('"', '""')}"`
            : value,
        )
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "clients.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export ready", "Your CSV download has started.");
  }

  async function toggleClientStatus(client: ClientRecord) {
    const nextStatus: ClientStatus =
      client.status === "Active" ? "Inactive" : "Active";
    try {
      await updateClient(client.id, {
        status: toApiClientStatus(nextStatus),
      });
      toast.success(
        nextStatus === "Active" ? "Client reactivated" : "Client deactivated",
        client.name,
      );
      await refresh();
    } catch (error) {
      toast.error(
        "Unable to update client",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Client Companies"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Client Companies
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Manage the businesses you serve, their contracts, and deployed
              workforce.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Export
            </button>
            <button
              type="button"
              onClick={() => router.push("/clients/new")}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              + Add Client Company
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Clients"
            value={stats.total}
            hint="All client companies"
          />
          <StatCard
            label="Active Clients"
            value={stats.active}
            hint="Currently operational"
            hintTone="success"
          />
          <StatCard
            label="Expiring Contracts"
            value={stats.expiring}
            hint="Need renewal attention"
            hintTone="warning"
          />
          <StatCard
            label="Deployed Employees"
            value={stats.deployed}
            hint="Assigned across clients"
            hintTone="success"
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-navy">
              Client directory
            </h2>
            <p className="mt-1 text-sm text-muted">
              Search, filter, and manage your client companies.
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
                  placeholder="Search by client name, email, industry or account manager"
                  className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
                {clientQuickTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setQuickTab(tab.id)}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                      quickTab === tab.id
                        ? "bg-navy text-white"
                        : "bg-surface text-muted hover:text-navy"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <CustomSelect
                label="Client Status"
                value={status}
                onChange={(value) => setStatus(value as ClientStatus | "all")}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" },
                ]}
              />
              <CustomSelect
                label="Contract Status"
                value={contractStatus}
                onChange={(value) =>
                  setContractStatus(value as ContractStatus | "all")
                }
                options={[
                  { value: "all", label: "All contract statuses" },
                  { value: "Active", label: "Active" },
                  { value: "Expiring soon", label: "Expiring soon" },
                  { value: "Ended", label: "Ended" },
                ]}
              />
              <CustomSelect
                label="Industry"
                value={industry}
                onChange={setIndustry}
                options={[
                  { value: "all", label: "All industries" },
                  ...industries.map((item) => ({ value: item, label: item })),
                ]}
              />
              <CustomSelect
                label="Account Manager"
                value={accountManager}
                onChange={setAccountManager}
                options={[
                  { value: "all", label: "All managers" },
                  ...managers.map((item) => ({ value: item, label: item })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm text-muted">Loading clients…</p>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={
                clients.length === 0
                  ? "No client companies yet."
                  : "No clients match your filters."
              }
              description={
                clients.length === 0
                  ? "Add your first client company to start managing contracts and deployments."
                  : "Try adjusting your search or clearing some filters."
              }
              actionLabel={clients.length === 0 ? "Add Client Company" : "Clear filters"}
              onAction={
                clients.length === 0
                  ? () => router.push("/clients/new")
                  : clearFilters
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[960px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Client Company</th>
                      <th className="px-5 py-3 font-medium">Active Employees</th>
                      <th className="px-5 py-3 font-medium">Active Contracts</th>
                      <th className="px-5 py-3 font-medium">Contract Status</th>
                      <th className="px-5 py-3 font-medium">Account Manager</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.map((client) => (
                      <tr
                        key={client.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => openClient(client)}
                            className="flex items-start gap-3 text-left"
                          >
                            <span
                              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                              style={{ backgroundColor: client.accent }}
                            >
                              {client.initials}
                            </span>
                            <span>
                              <span className="block font-semibold text-navy">
                                {client.name}
                              </span>
                              <span className="block text-xs text-muted">
                                {client.industry} · {client.city}
                              </span>
                              <span className="mt-1 block text-xs text-muted">
                                {client.email}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td className="px-5 py-4 font-medium text-navy">
                          {client.activeEmployees.toLocaleString()}
                        </td>
                        <td className="px-5 py-4 text-navy">
                          {client.activeContracts}
                        </td>
                        <td className="px-5 py-4">
                          <ContractPill status={client.contractStatus} />
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {client.accountManager}
                        </td>
                        <td className="px-5 py-4">
                          <StatusPill status={client.status} />
                        </td>
                        <td className="px-5 py-4">
                          <RowActionsMenu
                            aria-label={`Actions for ${client.name}`}
                            widthClassName="w-52"
                            items={[
                              {
                                label: "View Client",
                                onClick: () => openClient(client),
                              },
                              {
                                label: "View Contracts",
                                onClick: () =>
                                  router.push("/contracts-deployments"),
                              },
                              {
                                label: "View Deployed Employees",
                                onClick: () => router.push("/employees"),
                              },
                              {
                                label: "Manage Invoices",
                                onClick: () =>
                                  router.push("/client-invoicing"),
                              },
                              {
                                label:
                                  client.status === "Active"
                                    ? "Deactivate Client"
                                    : "Reactivate Client",
                                tone: "warning",
                                separatorBefore: true,
                                onClick: () => void toggleClientStatus(client),
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filtered.length}
                itemLabel="clients"
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </>
          )}
        </section>
      </div>
    </>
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

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="px-6 py-16 text-center">
      <h3 className="text-lg font-semibold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        {actionLabel}
      </button>
    </div>
  );
}
