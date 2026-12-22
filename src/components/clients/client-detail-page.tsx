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
import { DataTable } from "@/components/ui/data-table";
import { formatMoney } from "@/lib/money";
import { ConfirmDialog } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import {
  deleteClientContact,
  getClient,
  listClientContacts,
  listClientContracts,
  listClientInvoices,
  updateClient,
  type ApiClientContact,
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

const clientStatusTone: Record<ClientStatus, PillTone> = {
  Active: "success",
  Inactive: "muted",
};

const contractStatusTone: Record<ContractStatus, PillTone> = {
  Active: "success",
  "Expiring soon": "warning",
  Ended: "muted",
};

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
  const [editingContact, setEditingContact] = useState<ApiClientContact | null>(null);
  const [removingContact, setRemovingContact] = useState<ClientContactView | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [rawContacts, setRawContacts] = useState<ApiClientContact[]>([]);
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
  const [confirmStatusToggle, setConfirmStatusToggle] = useState(false);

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
    setRawContacts(contactRows);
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
      setConfirmStatusToggle(false);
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
                    <Pill tone={clientStatusTone[client.status]}>
                      {client.status}
                    </Pill>
                    <Pill tone={contractStatusTone[client.contractStatus]}>
                      {client.contractStatus}
                    </Pill>
                  </div>
                  <p className="mt-1.5 text-sm text-muted">
                    {client.industry} · {client.city}
                  </p>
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
                  onClick={() => setConfirmStatusToggle(true)}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                >
                  {client.status === "Active" ? "Deactivate" : "Reactivate"}
                </button>
              </div>
            </header>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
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
                value={formatMoney(
                  invoices
                    .filter(
                      (row) =>
                        row.status === "issued" ||
                        row.status === "partially_paid" ||
                        row.status === "overdue",
                    )
                    .reduce((sum, row) => sum + row.balanceDue, 0),
                  invoices[0]?.currency || "NGN",
                )}
                hint="Open invoice balance"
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
                <DataTable
                  caption="Client contacts"
                  rows={contacts}
                  rowKey={(contact) => contact.id}
                  tableClassName="min-w-[640px] whitespace-nowrap"
                  columns={[
                    {
                      id: "name",
                      header: "Name",
                      className: "font-medium text-navy",
                      cell: (contact) => contact.name,
                    },
                    {
                      id: "title",
                      header: "Title",
                      className: "text-muted",
                      cell: (contact) => contact.title,
                    },
                    {
                      id: "email",
                      header: "Email",
                      className: "text-muted",
                      cell: (contact) => contact.email,
                    },
                    {
                      id: "phone",
                      header: "Phone",
                      className: "text-muted",
                      cell: (contact) => contact.phone,
                    },
                    {
                      id: "flags",
                      header: "Flags",
                      cell: (contact) => (
                        <div className="flex flex-wrap gap-1.5">
                          {contact.isPrimary ? (
                            <Pill tone="success">Primary</Pill>
                          ) : null}
                          {contact.isSupervisor ? (
                            <Pill tone="success">Supervisor</Pill>
                          ) : null}
                          {!contact.isPrimary && !contact.isSupervisor ? (
                            <span className="text-muted">—</span>
                          ) : null}
                        </div>
                      ),
                    },
                    ...(canEdit
                      ? [
                          {
                            id: "actions",
                            header: "",
                            className: "text-right",
                            cell: (contact: ClientContactView) => (
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingContact(
                                      rawContacts.find((row) => row.id === contact.id) ?? null,
                                    )
                                  }
                                  className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-navy hover:bg-surface"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRemovingContact(contact)}
                                  className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-danger hover:bg-surface"
                                >
                                  Remove
                                </button>
                              </div>
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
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
                  <DataTable
                    caption="Outstanding invoices"
                    rows={openRows}
                    rowKey={(row) => row.id}
                    tableClassName="min-w-[720px] whitespace-nowrap"
                    columns={[
                      {
                        id: "invoice",
                        header: "Invoice",
                        className: "font-medium text-navy",
                        cell: (row) => row.invoiceNumber,
                      },
                      {
                        id: "period",
                        header: "Period",
                        className: "text-muted",
                        cell: (row) => (
                          <>
                            {row.periodStart} → {row.periodEnd}
                          </>
                        ),
                      },
                      {
                        id: "status",
                        header: "Status",
                        className: "capitalize text-navy",
                        cell: (row) => row.status.replaceAll("_", " "),
                      },
                      {
                        id: "due",
                        header: "Due",
                        className: "text-muted",
                        cell: (row) => row.dueDate || "—",
                      },
                      {
                        id: "balance",
                        header: "Balance",
                        className: "font-semibold text-navy",
                        cell: (row) => (
                          formatMoney(row.balanceDue, row.currency)
                        ),
                      },
                    ]}
                  />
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
                <DataTable
                  caption="Client contracts"
                  rows={contracts}
                  rowKey={(contract) => contract.id}
                  tableClassName="min-w-[800px] whitespace-nowrap"
                  columns={[
                    {
                      id: "title",
                      header: "Title",
                      className: "font-medium text-navy",
                      cell: (contract) => contract.title,
                    },
                    {
                      id: "type",
                      header: "Type",
                      className: "text-muted",
                      cell: (contract) => contract.contractType,
                    },
                    {
                      id: "status",
                      header: "Status",
                      cell: (contract) => (
                        <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy">
                          {contract.status}
                        </span>
                      ),
                    },
                    {
                      id: "start",
                      header: "Start",
                      className: "text-muted",
                      cell: (contract) => contract.startDate,
                    },
                    {
                      id: "end",
                      header: "End",
                      className: "text-muted",
                      cell: (contract) => contract.endDate,
                    },
                    {
                      id: "headcount",
                      header: "Headcount",
                      className: "text-navy",
                      cell: (contract) => contract.employeeCount,
                    },
                    {
                      id: "fee",
                      header: "Fee",
                      className: "text-navy",
                      cell: (contract) => contract.serviceFee,
                    },
                  ]}
                />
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
      {editingContact && client ? (
        <AddClientContactModal
          clientId={client.id}
          contact={editingContact}
          onClose={() => setEditingContact(null)}
          onAdded={() => void refresh()}
        />
      ) : null}
      {confirmStatusToggle && client ? (
        <ConfirmDialog
          title={
            client.status === "Active"
              ? "Deactivate client?"
              : "Reactivate client?"
          }
          description={
            client.status === "Active"
              ? `${client.name} will be marked inactive. You can reactivate them later.`
              : `${client.name} will be marked active again.`
          }
          confirmLabel={
            client.status === "Active" ? "Deactivate" : "Reactivate"
          }
          tone={client.status === "Active" ? "danger" : "primary"}
          busy={statusBusy}
          busyLabel={
            client.status === "Active" ? "Deactivating…" : "Reactivating…"
          }
          onCancel={() => setConfirmStatusToggle(false)}
          onConfirm={() => void toggleStatus()}
        />
      ) : null}
      {removingContact && client ? (
        <ConfirmDialog
          title="Remove contact?"
          description={`${removingContact.name} will be removed from ${client.name}. This cannot be undone.`}
          confirmLabel="Remove contact"
          tone="danger"
          busy={removeBusy}
          busyLabel="Removing…"
          onCancel={() => setRemovingContact(null)}
          onConfirm={() => {
            const contactId = removingContact.id;
            setRemoveBusy(true);
            void deleteClientContact(client.id, contactId)
              .then(() => {
                toast.success("Contact removed", removingContact.name);
                setRemovingContact(null);
                void refresh();
              })
              .catch((err: unknown) => {
                toast.error(
                  "Unable to remove contact",
                  err instanceof Error ? err.message : "Please try again.",
                );
              })
              .finally(() => setRemoveBusy(false));
          }}
        />
      ) : null}
    </>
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