"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  AddClientContactModal,
  EditClientModal,
} from "@/components/clients/client-detail-modals";
import { Topbar } from "@/components/dashboard/topbar";
import {
  getClient,
  listClientContacts,
  listClientContracts,
  listClientInvoices,
  updateClient,
  type ApiClientInvoice,
} from "@/lib/api";
import {
  formatClientDateLabel,
  mapClient,
  mapClientContact,
  mapClientContract,
  toApiClientStatus,
  type ClientContactView,
  type ClientContractView,
} from "@/lib/client-map";
import type {
  ClientRecord,
  ClientStatus,
  ContractStatus,
} from "@/lib/demo-clients";
import { toast } from "@/lib/toast";

type ClientDetailPageProps = {
  clientId: string;
};

export function ClientDetailPage({ clientId }: ClientDetailPageProps) {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const { can } = useCompanySession();
  const canEdit = can("clients.update");
  const [editOpen, setEditOpen] = useState(false);
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [client, setClient] = useState<ClientRecord | null>(null);
  const [detail, setDetail] = useState<{
    registrationNumber: string;
    billingAddress: string;
    operationalAddress: string;
    notes: string;
    slug: string;
    createdAt: string;
    updatedAt: string;
  } | null>(null);
  const [contacts, setContacts] = useState<ClientContactView[]>([]);
  const [contracts, setContracts] = useState<ClientContractView[]>([]);
  const [invoices, setInvoices] = useState<ApiClientInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [row, contactRows, contractRows, invoiceData] = await Promise.all([
      getClient(clientId),
      listClientContacts(clientId),
      listClientContracts(clientId),
      listClientInvoices({ clientId }).catch(() => ({
        items: [] as ApiClientInvoice[],
        stats: {},
      })),
    ]);
    setClient(mapClient(row));
    setDetail({
      registrationNumber: row.registrationNumber?.trim() || "—",
      billingAddress: row.billingAddress?.trim() || "—",
      operationalAddress: row.operationalAddress?.trim() || "—",
      notes: row.notes?.trim() || "—",
      slug: row.slug,
      createdAt: formatClientDateLabel(row.createdAt),
      updatedAt: formatClientDateLabel(row.updatedAt),
    });
    setContacts(contactRows.map(mapClientContact));
    setContracts(contractRows.map(mapClientContract));
    setInvoices(invoiceData.items);
  }, [clientId]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          const message =
            error instanceof Error ? error.message : "Please try again.";
          if (/not found/i.test(message)) {
            setNotFound(true);
          } else {
            toast.error("Unable to load client", message);
            setNotFound(true);
          }
          setClient(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  async function toggleStatus() {
    if (!client) return;
    const nextStatus: ClientStatus =
      client.status === "Active" ? "Inactive" : "Active";
    setStatusBusy(true);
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
    } finally {
      setStatusBusy(false);
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Client Companies / View"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/clients"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-navy"
          >
            <span aria-hidden>←</span> Back to clients
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-muted">Loading client…</p>
        ) : notFound || !client || !detail ? (
          <div className="max-w-lg space-y-3">
            <h1 className="text-2xl font-semibold text-navy">
              Client not found
            </h1>
            <p className="text-sm text-muted">
              This client company may have been removed or you may not have
              access.
            </p>
            <Link
              href="/clients"
              className="inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Back to clients
            </Link>
          </div>
        ) : (
          <>
            <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <span
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white"
                  style={{ backgroundColor: client.accent }}
                >
                  {client.initials}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
                      {client.name}
                    </h1>
                    <StatusPill status={client.status} />
                    <ContractPill status={client.contractStatus} />
                  </div>
                  <p className="mt-1.5 text-sm text-muted">
                    {client.industry} · {client.city}
                  </p>
                  <p className="mt-1 text-xs text-muted">/{detail.slug}</p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                  >
                    Edit client
                  </button>
                ) : null}
                <Link
                  href="/contracts-deployments"
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Contracts
                </Link>
                <Link
                  href="/employees"
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Employees
                </Link>
                <Link
                  href={`/client-invoicing?clientId=${client.id}`}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Invoices
                </Link>
                <button
                  type="button"
                  disabled={statusBusy}
                  onClick={() => void toggleStatus()}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                >
                  {client.status === "Active" ? "Deactivate" : "Reactivate"}
                </button>
              </div>
            </header>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Active employees"
                value={client.activeEmployees}
                hint="Currently deployed"
              />
              <StatCard
                label="Active contracts"
                value={client.activeContracts}
                hint="Live service agreements"
              />
              <StatCard
                label="Contacts"
                value={contacts.length}
                hint="People on this account"
              />
              <StatCard
                label="Outstanding"
                value={invoices
                  .filter(
                    (row) =>
                      row.status === "issued" ||
                      row.status === "partially_paid" ||
                      row.status === "overdue",
                  )
                  .reduce((sum, row) => sum + row.balanceDue, 0)}
                hint="Open invoice balance"
                format="money"
                currency={invoices[0]?.currency}
              />
            </div>

            <section className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <h2 className="text-base font-semibold text-navy">
                Company details
              </h2>
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <DetailTile label="Industry" value={client.industry} />
                <DetailTile
                  label="Registration number"
                  value={detail.registrationNumber}
                />
                <DetailTile label="Primary contact" value={client.accountManager} />
                <DetailTile label="Email" value={client.email} />
                <DetailTile label="Phone" value={client.phone} />
                <DetailTile label="City" value={client.city} />
                <DetailTile
                  label="Billing address"
                  value={detail.billingAddress}
                  multiline
                />
                <DetailTile
                  label="Operational address"
                  value={detail.operationalAddress}
                  multiline
                />
                <DetailTile label="Created" value={detail.createdAt} />
                <DetailTile label="Last updated" value={detail.updatedAt} />
                <DetailTile label="Notes" value={detail.notes} multiline />
              </dl>
            </section>

            <section className="rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-6 py-5">
                <div>
                  <h2 className="text-base font-semibold text-navy">Contacts</h2>
                  <p className="mt-1 text-sm text-muted">
                    People linked to this client company.
                  </p>
                </div>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => setAddContactOpen(true)}
                    className="rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
                  >
                    + Add contact
                  </button>
                ) : null}
              </div>
              {contacts.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-muted">
                  No contacts yet for this client.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-[640px] w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-5 py-3 font-medium">Name</th>
                        <th className="px-5 py-3 font-medium">Title</th>
                        <th className="px-5 py-3 font-medium">Email</th>
                        <th className="px-5 py-3 font-medium">Phone</th>
                        <th className="px-5 py-3 font-medium">Flags</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contacts.map((contact) => (
                        <tr
                          key={contact.id}
                          className="border-t border-border"
                        >
                          <td className="px-5 py-3.5 font-medium text-navy">
                            {contact.name}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {contact.title}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {contact.email}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {contact.phone}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap gap-1.5">
                              {contact.isPrimary ? (
                                <FlagPill label="Primary" />
                              ) : null}
                              {contact.isSupervisor ? (
                                <FlagPill label="Supervisor" />
                              ) : null}
                              {!contact.isPrimary && !contact.isSupervisor ? (
                                <span className="text-muted">—</span>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-6 py-5">
                <div>
                  <h2 className="text-base font-semibold text-navy">
                    Outstanding invoices
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Issued, partially paid, and overdue balances for this
                    client.
                  </p>
                </div>
                <Link
                  href={`/client-invoicing?clientId=${client.id}`}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  View all invoices
                </Link>
              </div>
              {(() => {
                const openRows = invoices.filter(
                  (row) =>
                    row.status === "issued" ||
                    row.status === "partially_paid" ||
                    row.status === "overdue",
                );
                if (openRows.length === 0) {
                  return (
                    <p className="px-6 py-10 text-center text-sm text-muted">
                      No outstanding invoices for this client.
                    </p>
                  );
                }
                return (
                  <div className="overflow-x-auto">
                    <table className="min-w-[720px] w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                        <tr>
                          <th className="px-5 py-3 font-medium">Invoice</th>
                          <th className="px-5 py-3 font-medium">Period</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                          <th className="px-5 py-3 font-medium">Due</th>
                          <th className="px-5 py-3 font-medium">Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {openRows.map((row) => (
                          <tr key={row.id} className="border-t border-border">
                            <td className="px-5 py-3.5 font-medium text-navy">
                              {row.invoiceNumber}
                            </td>
                            <td className="px-5 py-3.5 text-muted">
                              {row.periodStart} → {row.periodEnd}
                            </td>
                            <td className="px-5 py-3.5 capitalize text-navy">
                              {row.status.replaceAll("_", " ")}
                            </td>
                            <td className="px-5 py-3.5 text-muted">
                              {row.dueDate || "—"}
                            </td>
                            <td className="px-5 py-3.5 font-semibold text-navy">
                              {row.currency}{" "}
                              {row.balanceDue.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </section>

            <section className="rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-6 py-5">
                <div>
                  <h2 className="text-base font-semibold text-navy">
                    Contracts
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Service agreements for this client.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/contracts/new")}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  + New contract
                </button>
              </div>
              {contracts.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-muted">
                  No contracts yet for this client.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-[800px] w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-5 py-3 font-medium">Title</th>
                        <th className="px-5 py-3 font-medium">Type</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Start</th>
                        <th className="px-5 py-3 font-medium">End</th>
                        <th className="px-5 py-3 font-medium">Headcount</th>
                        <th className="px-5 py-3 font-medium">Fee</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contracts.map((contract) => (
                        <tr
                          key={contract.id}
                          className="border-t border-border"
                        >
                          <td className="px-5 py-3.5 font-medium text-navy">
                            {contract.title}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {contract.contractType}
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
                              {contract.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {contract.startDate}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {contract.endDate}
                          </td>
                          <td className="px-5 py-3.5 text-navy">
                            {contract.employeeCount}
                          </td>
                          <td className="px-5 py-3.5 text-navy">
                            {contract.serviceFee}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
      {editOpen && client && detail ? (
        <EditClientModal
          clientId={client.id}
          initial={{
            name: client.name,
            industry: client.industry === "—" ? "" : client.industry,
            registrationNumber:
              detail.registrationNumber === "—" ? "" : detail.registrationNumber,
            billingAddress:
              detail.billingAddress === "—" ? "" : detail.billingAddress,
            operationalAddress:
              detail.operationalAddress === "—"
                ? ""
                : detail.operationalAddress,
            notes: detail.notes === "—" ? "" : detail.notes,
          }}
          onClose={() => setEditOpen(false)}
          onSaved={() => void refresh()}
        />
      ) : null}
      {addContactOpen && client ? (
        <AddClientContactModal
          clientId={client.id}
          onClose={() => setAddContactOpen(false)}
          onAdded={() => void refresh()}
        />
      ) : null}
    </>
  );
}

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

function FlagPill({ label }: { label: string }) {
  return (
    <span className="inline-flex rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
      {label}
    </span>
  );
}

function DetailTile({
  label,
  value,
  multiline,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-border bg-surface/50 px-3 py-3 ${
        multiline ? "sm:col-span-2" : ""
      }`}
    >
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd
        className={`mt-1 text-navy ${multiline ? "whitespace-pre-wrap" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  format,
  currency,
}: {
  label: string;
  value: number;
  hint: string;
  format?: "money";
  currency?: string;
}) {
  const display =
    format === "money"
      ? `${currency || "NGN"} ${value.toLocaleString(undefined, {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })}`
      : value.toLocaleString();
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {display}
      </p>
      <p className="mt-2 text-xs font-medium text-muted">{hint}</p>
    </article>
  );
}
