"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { FieldInput, FieldSelect, FieldTextarea } from "@/components/clients/form-fields";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createDeployment,
  endDeployment,
  listClientContacts,
  listClients,
  listContracts,
  listDepartments,
  listDeployments,
  listEmployees,
  listLocations,
  reassignDeployment,
  updateContract,
  type ApiClient,
  type ApiClientContact,
  type ApiDepartment,
  type ApiEmployeeListItem,
  type ApiLocation,
} from "@/lib/api";
import {
  contractStatusOptions,
  contractTypeOptions,
  contractsDeploymentsTabs,
  deploymentStatusOptions,
  mapApiContract,
  mapApiDeployment,
  type ContractRecord,
  type ContractUiStatus,
  type ContractsDeploymentsTab,
  type DeploymentRecord,
  type DeploymentUiStatus,
} from "@/lib/demo-contracts-deployments";
import { toast } from "@/lib/toast";

type StructureOption = { id: string; name: string };

function ContractStatusPill({ status }: { status: ContractUiStatus }) {
  const styles: Record<ContractUiStatus, string> = {
    Draft: "bg-surface text-muted",
    Active: "bg-primary-soft text-primary",
    "Expiring soon": "bg-[#fff4e5] text-warning",
    Expired: "bg-surface text-muted",
    Terminated: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function DeploymentStatusPill({ status }: { status: DeploymentUiStatus }) {
  const styles: Record<DeploymentUiStatus, string> = {
    Active: "bg-primary-soft text-primary",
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

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addYearsIso(iso: string, years: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setFullYear(date.getFullYear() + years);
  return date.toISOString().slice(0, 10);
}

export function ContractsDeploymentsPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<ContractsDeploymentsTab>("contracts");
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [deployments, setDeployments] = useState<DeploymentRecord[]>([]);
  const [contractStats, setContractStats] = useState({
    active: 0,
    expiringSoon: 0,
    contractedHeadcount: 0,
  });
  const [deploymentStats, setDeploymentStats] = useState({
    active: 0,
    ended: 0,
  });
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [contractStatus, setContractStatus] = useState<
    ContractUiStatus | "all"
  >("all");
  const [contractType, setContractType] = useState("all");
  const [deploymentStatus, setDeploymentStatus] = useState<
    DeploymentUiStatus | "all"
  >("all");
  const [clientId, setClientId] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [editContract, setEditContract] = useState<ContractRecord | null>(null);
  const [deployOpen, setDeployOpen] = useState(false);
  const [endTarget, setEndTarget] = useState<DeploymentRecord | null>(null);
  const [reassignTarget, setReassignTarget] = useState<DeploymentRecord | null>(
    null,
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [contractRes, deploymentRes, clientRows] = await Promise.all([
        listContracts(),
        listDeployments(),
        listClients(),
      ]);
      setContracts(contractRes.items.map(mapApiContract));
      setContractStats({
        active: contractRes.stats.active,
        expiringSoon: contractRes.stats.expiringSoon,
        contractedHeadcount: contractRes.stats.contractedHeadcount,
      });
      setDeployments(deploymentRes.items.map(mapApiDeployment));
      setDeploymentStats({
        active: deploymentRes.stats.active,
        ended: deploymentRes.stats.ended,
      });
      setClients(clientRows);
    } catch (error) {
      toast.error(
        "Unable to load contracts & deployments",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const clientOptions = useMemo(
    () =>
      clients
        .map((row) => ({ value: row.id, label: row.name }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [clients],
  );

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((row) => {
      if (contractStatus !== "all" && row.status !== contractStatus) return false;
      if (contractType !== "all" && row.contractType !== contractType) return false;
      if (clientId !== "all" && row.clientId !== clientId) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.reference.toLowerCase().includes(q) ||
        row.clientCompany.toLowerCase().includes(q) ||
        row.contractType.toLowerCase().includes(q)
      );
    });
  }, [contracts, search, contractStatus, contractType, clientId]);

  const filteredDeployments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deployments.filter((row) => {
      if (deploymentStatus !== "all" && row.status !== deploymentStatus) {
        return false;
      }
      if (clientId !== "all" && row.clientId !== clientId) return false;
      if (!q) return true;
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.employeeNumber.toLowerCase().includes(q) ||
        row.jobTitle.toLowerCase().includes(q) ||
        row.clientCompany.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q)
      );
    });
  }, [deployments, search, deploymentStatus, clientId]);

  const filtered =
    tab === "contracts" ? filteredContracts : filteredDeployments;

  const hasActiveFilters =
    Boolean(search.trim()) ||
    clientId !== "all" ||
    (tab === "contracts" &&
      (contractStatus !== "all" || contractType !== "all")) ||
    (tab === "deployments" && deploymentStatus !== "all");

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedContracts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredContracts.slice(start, start + pageSize);
  }, [filteredContracts, currentPage, pageSize]);
  const pagedDeployments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDeployments.slice(start, start + pageSize);
  }, [filteredDeployments, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, contractStatus, contractType, deploymentStatus, clientId, pageSize, tab]);

  function clearFilters() {
    setSearch("");
    setContractStatus("all");
    setContractType("all");
    setDeploymentStatus("all");
    setClientId("all");
    setPage(1);
  }

  async function renewContract(row: ContractRecord) {
    const base = row.endDateIso || todayIso();
    const nextEnd = addYearsIso(base, 1);
    const renewalDate = (() => {
      const date = new Date(`${nextEnd}T00:00:00`);
      date.setMonth(date.getMonth() - 3);
      return date.toISOString().slice(0, 10);
    })();
    try {
      await updateContract(row.id, {
        status: "active",
        endDate: nextEnd,
        renewalDate,
      });
      toast.success("Contract renewed", `${row.reference} extended to ${nextEnd}`);
      await loadData();
    } catch (error) {
      toast.error(
        "Could not renew",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Contracts & Deployments"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Contracts & Deployments
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Track client agreements and the employees currently placed under
              them.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => router.push("/contract-renewals")}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Renewals board
            </button>
            <button
              type="button"
              onClick={() => {
                if (tab === "contracts") {
                  router.push("/contracts/new");
                  return;
                }
                setDeployOpen(true);
              }}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              {tab === "contracts" ? "+ Add Contract" : "+ Deploy Employee"}
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Active Contracts"
            value={contractStats.active}
            hint={
              loading
                ? "Loading…"
                : `${contractStats.expiringSoon} expiring soon`
            }
            hintTone={contractStats.expiringSoon > 0 ? "warning" : "success"}
          />
          <StatCard
            label="Contracted Headcount"
            value={contractStats.contractedHeadcount}
            hint="Across active & renewing deals"
          />
          <StatCard
            label="Active Deployments"
            value={deploymentStats.active}
            hint="Employees currently placed"
            hintTone="success"
          />
          <StatCard
            label="Ended Deployments"
            value={deploymentStats.ended}
            hint="Historical placements"
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-navy">
                  Agreements & placements
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Switch between client contracts and live deployment records.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {contractsDeploymentsTabs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                      tab === item.id
                        ? "bg-navy text-white"
                        : "bg-surface text-muted hover:text-navy"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 border-b border-border px-5 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <label className="relative min-w-0 flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={
                    tab === "contracts"
                      ? "Search by contract title, reference, client or type"
                      : "Search by employee, ID, client, department or location"
                  }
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

            {tab === "contracts" ? (
              <div className="grid gap-3 md:grid-cols-3">
                <CustomSelect
                  label="Contract Status"
                  value={contractStatus}
                  onChange={(value) =>
                    setContractStatus(value as ContractUiStatus | "all")
                  }
                  options={[
                    { value: "all", label: "All statuses" },
                    ...contractStatusOptions.map((option) => ({
                      value: option,
                      label: option,
                    })),
                  ]}
                />
                <CustomSelect
                  label="Contract Type"
                  value={contractType}
                  onChange={setContractType}
                  options={[
                    { value: "all", label: "All types" },
                    ...contractTypeOptions.map((option) => ({
                      value: option,
                      label: option,
                    })),
                  ]}
                />
                <CustomSelect
                  label="Client Company"
                  value={clientId}
                  onChange={setClientId}
                  options={[
                    { value: "all", label: "All clients" },
                    ...clientOptions,
                  ]}
                />
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                <CustomSelect
                  label="Deployment Status"
                  value={deploymentStatus}
                  onChange={(value) =>
                    setDeploymentStatus(value as DeploymentUiStatus | "all")
                  }
                  options={[
                    { value: "all", label: "All statuses" },
                    ...deploymentStatusOptions.map((option) => ({
                      value: option,
                      label: option,
                    })),
                  ]}
                />
                <CustomSelect
                  label="Client Company"
                  value={clientId}
                  onChange={setClientId}
                  options={[
                    { value: "all", label: "All clients" },
                    ...clientOptions,
                  ]}
                />
              </div>
            )}
          </div>

          {loading && filtered.length === 0 ? (
            <EmptyState
              title="Loading…"
              description="Fetching contracts and deployments."
              actionLabel="Refresh"
              onAction={() => void loadData()}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={
                tab === "contracts"
                  ? "No contracts match your filters."
                  : "No deployments match your filters."
              }
              description="Try adjusting your search or clearing some filters."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          ) : tab === "contracts" ? (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[1080px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Contract</th>
                      <th className="px-5 py-3 font-medium">Client</th>
                      <th className="px-5 py-3 font-medium">Type</th>
                      <th className="px-5 py-3 font-medium">Headcount</th>
                      <th className="px-5 py-3 font-medium">Term</th>
                      <th className="px-5 py-3 font-medium">Fee</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedContracts.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setEditContract(row)}
                            className="max-w-[280px] text-left whitespace-normal"
                          >
                            <span className="block font-semibold text-navy">
                              {row.title}
                            </span>
                            <span className="mt-1 block text-xs text-muted">
                              {row.reference}
                            </span>
                          </button>
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {row.clientCompany}
                        </td>
                        <td className="px-5 py-4 text-navy">
                          {row.contractType}
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-medium text-navy">
                            {row.deployedCount.toLocaleString()}
                          </span>
                          <span className="text-muted">
                            {" "}
                            / {row.employeeCount.toLocaleString()}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-muted">
                          <span className="block">{row.startDate}</span>
                          <span className="mt-1 block text-xs">
                            {row.endDate
                              ? `Ends ${row.endDate}`
                              : "Open-ended"}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-medium text-navy">
                          {row.serviceFee}
                        </td>
                        <td className="px-5 py-4">
                          <ContractStatusPill status={row.status} />
                        </td>
                        <td className="px-5 py-4">
                          <RowActionsMenu
                            aria-label={`Actions for ${row.title}`}
                            widthClassName="w-52"
                            items={[
                              {
                                label: "Edit Contract",
                                onClick: () => setEditContract(row),
                              },
                              {
                                label: "View Deployments",
                                onClick: () => {
                                  setTab("deployments");
                                  setClientId(row.clientId);
                                  setSearch("");
                                  setDeploymentStatus("all");
                                },
                              },
                              {
                                label: "Renew Contract",
                                separatorBefore: true,
                                onClick: () => void renewContract(row),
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
                totalItems={filteredContracts.length}
                itemLabel="contracts"
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[1120px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Employee</th>
                      <th className="px-5 py-3 font-medium">Client</th>
                      <th className="px-5 py-3 font-medium">Department</th>
                      <th className="px-5 py-3 font-medium">Location</th>
                      <th className="px-5 py-3 font-medium">Supervisor</th>
                      <th className="px-5 py-3 font-medium">Start</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedDeployments.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/employees/${row.employeeId}`)
                            }
                            className="text-left"
                          >
                            <span className="block font-semibold text-navy">
                              {row.employeeName}
                            </span>
                            <span className="mt-1 block text-xs text-muted">
                              {row.employeeNumber} · {row.jobTitle}
                            </span>
                          </button>
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {row.clientCompany}
                        </td>
                        <td className="px-5 py-4 text-navy">
                          {row.department}
                        </td>
                        <td className="px-5 py-4 text-muted">{row.location}</td>
                        <td className="px-5 py-4 text-muted">
                          {row.supervisor ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          <span className="block">{row.startDate}</span>
                          <span className="mt-1 block text-xs">
                            {row.status === "Ended" && row.endDate
                              ? `Ended ${row.endDate}`
                              : row.expectedEndDate
                                ? `Expected ${row.expectedEndDate}`
                                : "Open-ended"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <DeploymentStatusPill status={row.status} />
                        </td>
                        <td className="px-5 py-4">
                          <RowActionsMenu
                            aria-label={`Actions for ${row.employeeName}`}
                            widthClassName="w-52"
                            items={[
                              {
                                label: "View Employee",
                                onClick: () =>
                                  router.push(`/employees/${row.employeeId}`),
                              },
                              ...(row.status === "Active"
                                ? [
                                    {
                                      label: "Reassign",
                                      onClick: () => setReassignTarget(row),
                                    },
                                    {
                                      label: "End Deployment",
                                      tone: "warning" as const,
                                      separatorBefore: true,
                                      onClick: () => setEndTarget(row),
                                    },
                                  ]
                                : []),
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
                totalItems={filteredDeployments.length}
                itemLabel="deployments"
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

      {editContract ? (
        <EditContractModal
          contract={editContract}
          onClose={() => setEditContract(null)}
          onSaved={async () => {
            setEditContract(null);
            await loadData();
          }}
        />
      ) : null}
      {deployOpen ? (
        <DeployEmployeeModal
          clients={clients}
          onClose={() => setDeployOpen(false)}
          onSaved={async () => {
            setDeployOpen(false);
            setTab("deployments");
            await loadData();
          }}
        />
      ) : null}
      {endTarget ? (
        <EndDeploymentModal
          deployment={endTarget}
          onClose={() => setEndTarget(null)}
          onSaved={async () => {
            setEndTarget(null);
            await loadData();
          }}
        />
      ) : null}
      {reassignTarget ? (
        <ReassignDeploymentModal
          deployment={reassignTarget}
          clients={clients}
          onClose={() => setReassignTarget(null)}
          onSaved={async () => {
            setReassignTarget(null);
            await loadData();
          }}
        />
      ) : null}
    </>
  );
}

function EditContractModal({
  contract,
  onClose,
  onSaved,
}: {
  contract: ContractRecord;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState(contract.title);
  const [contractType, setContractType] = useState(contract.contractType);
  const [status, setStatus] = useState(contract.apiStatus);
  const [startDate, setStartDate] = useState(contract.startDateIso);
  const [endDate, setEndDate] = useState(contract.endDateIso ?? "");
  const [renewalDate, setRenewalDate] = useState(contract.renewalDateIso ?? "");
  const [employeeCount, setEmployeeCount] = useState(
    String(contract.employeeCount || ""),
  );
  const [serviceFee, setServiceFee] = useState(contract.serviceFeeRaw);
  const [paymentTerms, setPaymentTerms] = useState(
    contract.paymentTerms === "—" ? "" : contract.paymentTerms,
  );
  const [notes, setNotes] = useState(contract.notes);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await updateContract(contract.id, {
        title: title.trim(),
        contractType: contractType === "—" ? undefined : contractType,
        status,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        renewalDate: renewalDate || undefined,
        employeeCount: employeeCount ? Number(employeeCount) : undefined,
        serviceFee: serviceFee || undefined,
        paymentTerms: paymentTerms || undefined,
        notes: notes || undefined,
      });
      toast.success("Contract updated", contract.reference);
      await onSaved();
    } catch (error) {
      toast.error(
        "Could not save",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Edit contract"
      description={contract.reference}
      onClose={onClose}
      primaryLabel={saving ? "Saving…" : "Save changes"}
      onPrimary={() => void save()}
      primaryDisabled={saving || !title.trim()}
    >
      <FieldInput id="edit-title" label="Title" required value={title} onChange={setTitle} />
      <FieldSelect
        label="Type"
        value={contractTypeOptions.includes(contractType as (typeof contractTypeOptions)[number]) ? contractType : contractTypeOptions[0]}
        onChange={setContractType}
        options={[...contractTypeOptions]}
      />
      <FieldSelect
        label="Status"
        value={status}
        onChange={(value) =>
          setStatus(value as "draft" | "active" | "expired" | "terminated")
        }
        options={["draft", "active", "expired", "terminated"]}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldInput id="edit-start" label="Start date" type="date" value={startDate} onChange={setStartDate} />
        <FieldInput id="edit-end" label="End date" type="date" value={endDate} onChange={setEndDate} />
      </div>
      <FieldInput id="edit-renewal" label="Renewal date" type="date" value={renewalDate} onChange={setRenewalDate} />
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldInput id="edit-count" label="Employee count" value={employeeCount} onChange={setEmployeeCount} />
        <FieldInput id="edit-fee" label="Service fee" value={serviceFee} onChange={setServiceFee} />
      </div>
      <FieldInput id="edit-terms" label="Payment terms" value={paymentTerms} onChange={setPaymentTerms} />
      <FieldTextarea id="edit-notes" label="Notes" value={notes} onChange={setNotes} />
    </ModalShell>
  );
}

function DeployEmployeeModal({
  clients,
  onClose,
  onSaved,
}: {
  clients: ApiClient[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [employees, setEmployees] = useState<ApiEmployeeListItem[]>([]);
  const [departments, setDepartments] = useState<StructureOption[]>([]);
  const [locations, setLocations] = useState<StructureOption[]>([]);
  const [contacts, setContacts] = useState<ApiClientContact[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [clientId, setClientId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [supervisorContactId, setSupervisorContactId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [startDate, setStartDate] = useState(todayIso());
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [billingRate, setBillingRate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void listEmployees({ undeployed: true })
      .then((rows) => setEmployees(rows))
      .catch(() => setEmployees([]));
  }, []);

  useEffect(() => {
    if (!clientId) {
      setDepartments([]);
      setLocations([]);
      setContacts([]);
      return;
    }
    void Promise.all([
      listDepartments(clientId),
      listLocations(clientId),
      listClientContacts(clientId),
    ])
      .then(([deps, locs, people]) => {
        setDepartments(
          deps.map((row: ApiDepartment) => ({
            id: row.id,
            name: row.name,
          })),
        );
        setLocations(
          locs.map((row: ApiLocation) => ({
            id: row.id,
            name: row.name,
          })),
        );
        setContacts(people);
      })
      .catch(() => {
        setDepartments([]);
        setLocations([]);
        setContacts([]);
      });
  }, [clientId]);

  async function save() {
    if (!employeeId || !clientId || !startDate) {
      toast.error("Missing fields", "Employee, client and start date are required.");
      return;
    }
    setSaving(true);
    try {
      await createDeployment({
        employeeId,
        clientId,
        departmentId: departmentId || undefined,
        locationId: locationId || undefined,
        supervisorContactId: supervisorContactId || undefined,
        jobTitle: jobTitle || undefined,
        startDate,
        expectedEndDate: expectedEndDate || undefined,
        billingRate: billingRate || undefined,
        notes: notes || undefined,
      });
      toast.success("Employee deployed", "Active deployment created.");
      await onSaved();
    } catch (error) {
      toast.error(
        "Could not deploy",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const employeeOptions = employees.map((row) => ({
    value: row.id,
    label: `${row.firstName} ${row.lastName} (${row.employeeNumber})`,
  }));

  return (
    <ModalShell
      title="Deploy employee"
      description="Place an undeployed employee with a client."
      wide
      onClose={onClose}
      primaryLabel={saving ? "Deploying…" : "Deploy"}
      onPrimary={() => void save()}
      primaryDisabled={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CustomSelect
          label="Employee"
          value={employeeId}
          onChange={setEmployeeId}
          options={[
            { value: "", label: "Select employee" },
            ...employeeOptions,
          ]}
        />
        <CustomSelect
          label="Client"
          value={clientId}
          onChange={(value) => {
            setClientId(value);
            setDepartmentId("");
            setLocationId("");
            setSupervisorContactId("");
          }}
          options={[
            { value: "", label: "Select client" },
            ...clients.map((row) => ({ value: row.id, label: row.name })),
          ]}
        />
        <CustomSelect
          label="Department"
          value={departmentId}
          onChange={setDepartmentId}
          options={[
            { value: "", label: "Optional" },
            ...departments.map((row) => ({ value: row.id, label: row.name })),
          ]}
        />
        <CustomSelect
          label="Location"
          value={locationId}
          onChange={setLocationId}
          options={[
            { value: "", label: "Optional" },
            ...locations.map((row) => ({ value: row.id, label: row.name })),
          ]}
        />
        <CustomSelect
          label="Supervisor"
          value={supervisorContactId}
          onChange={setSupervisorContactId}
          options={[
            { value: "", label: "Optional" },
            ...contacts.map((row) => ({
              value: row.id,
              label: `${row.firstName} ${row.lastName}`,
            })),
          ]}
        />
        <FieldInput
          id="deploy-title"
          label="Job title"
          value={jobTitle}
          onChange={setJobTitle}
        />
        <FieldInput
          id="deploy-start"
          label="Start date"
          type="date"
          required
          value={startDate}
          onChange={setStartDate}
        />
        <FieldInput
          id="deploy-end"
          label="Expected end"
          type="date"
          value={expectedEndDate}
          onChange={setExpectedEndDate}
        />
        <div className="sm:col-span-2">
          <FieldInput
            id="deploy-rate"
            label="Billing rate"
            value={billingRate}
            onChange={setBillingRate}
            placeholder="e.g. 150000"
            hint="Amount you charge the client for this employee on this placement (used for client invoicing and workforce cost). Not the employee's salary."
          />
        </div>
        <div className="sm:col-span-2">
          <FieldTextarea
            id="deploy-notes"
            label="Notes"
            value={notes}
            onChange={setNotes}
          />
        </div>
      </div>
    </ModalShell>
  );
}

function EndDeploymentModal({
  deployment,
  onClose,
  onSaved,
}: {
  deployment: DeploymentRecord;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [endDate, setEndDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await endDeployment(deployment.id, {
        endDate,
        notes: notes || undefined,
      });
      toast.success("Deployment ended", deployment.employeeName);
      await onSaved();
    } catch (error) {
      toast.error(
        "Could not end deployment",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="End deployment"
      description={deployment.employeeName}
      onClose={onClose}
      primaryLabel={saving ? "Ending…" : "End deployment"}
      onPrimary={() => void save()}
      primaryDisabled={saving || !endDate}
    >
      <FieldInput id="end-date" label="End date" type="date" required value={endDate} onChange={setEndDate} />
      <FieldTextarea id="end-notes" label="Notes" value={notes} onChange={setNotes} />
    </ModalShell>
  );
}

function ReassignDeploymentModal({
  deployment,
  clients,
  onClose,
  onSaved,
}: {
  deployment: DeploymentRecord;
  clients: ApiClient[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [departments, setDepartments] = useState<StructureOption[]>([]);
  const [locations, setLocations] = useState<StructureOption[]>([]);
  const [contacts, setContacts] = useState<ApiClientContact[]>([]);
  const [clientId, setClientId] = useState(deployment.clientId);
  const [departmentId, setDepartmentId] = useState(deployment.departmentId ?? "");
  const [locationId, setLocationId] = useState(deployment.locationId ?? "");
  const [supervisorContactId, setSupervisorContactId] = useState(
    deployment.supervisorContactId ?? "",
  );
  const [jobTitle, setJobTitle] = useState(
    deployment.jobTitle === "—" ? "" : deployment.jobTitle,
  );
  const [startDate, setStartDate] = useState(todayIso());
  const [expectedEndDate, setExpectedEndDate] = useState(
    deployment.expectedEndDateIso ?? "",
  );
  const [billingRate, setBillingRate] = useState(deployment.billingRateRaw);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    void Promise.all([
      listDepartments(clientId),
      listLocations(clientId),
      listClientContacts(clientId),
    ])
      .then(([deps, locs, people]) => {
        setDepartments(
          deps.map((row: ApiDepartment) => ({
            id: row.id,
            name: row.name,
          })),
        );
        setLocations(
          locs.map((row: ApiLocation) => ({
            id: row.id,
            name: row.name,
          })),
        );
        setContacts(people);
      })
      .catch(() => {
        setDepartments([]);
        setLocations([]);
        setContacts([]);
      });
  }, [clientId]);

  async function save() {
    if (!clientId || !startDate) {
      toast.error("Missing fields", "Client and start date are required.");
      return;
    }
    setSaving(true);
    try {
      await reassignDeployment(deployment.id, {
        clientId,
        departmentId: departmentId || undefined,
        locationId: locationId || undefined,
        supervisorContactId: supervisorContactId || undefined,
        jobTitle: jobTitle || undefined,
        startDate,
        expectedEndDate: expectedEndDate || undefined,
        billingRate: billingRate || undefined,
        notes: notes || undefined,
      });
      toast.success("Deployment reassigned", deployment.employeeName);
      await onSaved();
    } catch (error) {
      toast.error(
        "Could not reassign",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Reassign deployment"
      description={deployment.employeeName}
      wide
      onClose={onClose}
      primaryLabel={saving ? "Reassigning…" : "Reassign"}
      onPrimary={() => void save()}
      primaryDisabled={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CustomSelect
          label="New client"
          value={clientId}
          onChange={(value) => {
            setClientId(value);
            setDepartmentId("");
            setLocationId("");
            setSupervisorContactId("");
          }}
          options={clients.map((row) => ({ value: row.id, label: row.name }))}
        />
        <FieldInput
          id="reassign-title"
          label="Job title"
          value={jobTitle}
          onChange={setJobTitle}
        />
        <CustomSelect
          label="Department"
          value={departmentId}
          onChange={setDepartmentId}
          options={[
            { value: "", label: "Optional" },
            ...departments.map((row) => ({ value: row.id, label: row.name })),
          ]}
        />
        <CustomSelect
          label="Location"
          value={locationId}
          onChange={setLocationId}
          options={[
            { value: "", label: "Optional" },
            ...locations.map((row) => ({ value: row.id, label: row.name })),
          ]}
        />
        <CustomSelect
          label="Supervisor"
          value={supervisorContactId}
          onChange={setSupervisorContactId}
          options={[
            { value: "", label: "Optional" },
            ...contacts.map((row) => ({
              value: row.id,
              label: `${row.firstName} ${row.lastName}`,
            })),
          ]}
        />
        <FieldInput
          id="reassign-start"
          label="New start date"
          type="date"
          required
          value={startDate}
          onChange={setStartDate}
        />
        <FieldInput
          id="reassign-end"
          label="Expected end"
          type="date"
          value={expectedEndDate}
          onChange={setExpectedEndDate}
        />
        <div className="sm:col-span-2">
          <FieldInput
            id="reassign-rate"
            label="Billing rate"
            value={billingRate}
            onChange={setBillingRate}
            placeholder="e.g. 150000"
            hint="Amount you charge the client for this employee on this placement (used for client invoicing and workforce cost). Not the employee's salary."
          />
        </div>
        <div className="sm:col-span-2">
          <FieldTextarea
            id="reassign-notes"
            label="Notes"
            value={notes}
            onChange={setNotes}
          />
        </div>
      </div>
    </ModalShell>
  );
}

function ModalShell({
  title,
  description,
  children,
  onClose,
  onPrimary,
  primaryLabel,
  primaryDisabled,
  wide,
}: {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
  onPrimary: () => void;
  primaryLabel: string;
  primaryDisabled?: boolean;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-xl ${
          wide ? "max-w-3xl" : "max-w-lg"
        }`}
      >
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-navy">{title}</h2>
              <p className="mt-1 text-sm text-muted">{description}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition hover:bg-surface hover:text-navy"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden>
                <path
                  d="M5 5l10 10M15 5 5 15"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
        <div className="space-y-4 px-5 py-5 sm:px-6">{children}</div>
        <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4 sm:px-6">
          <button
            type="button"
            disabled={primaryDisabled}
            onClick={onPrimary}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Cancel
          </button>
        </div>
      </div>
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
