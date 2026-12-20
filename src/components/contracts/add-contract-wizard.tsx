"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Dispatch,
  FormEvent,
  SetStateAction,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  FieldInput,
  FieldLabel,
  FieldSelect,
  FieldTextarea,
  NoteCard,
  SectionIntro,
} from "@/components/clients/form-fields";
import { CustomSelect } from "@/components/ui/custom-select";
import { Stepper } from "@/components/ui/stepper";
import {
  addContractSteps,
  billingCurrencyOptions,
  contractCreateStatusOptions,
  contractTypeOptions,
  initialAddContractForm,
  paymentTermsOptions,
  toApiContractStatus,
  type AddContractFormState,
} from "@/lib/add-contract-options";
import { createContract, listClients, type ApiClient } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";

function updateField<K extends keyof AddContractFormState>(
  setForm: Dispatch<SetStateAction<AddContractFormState>>,
  key: K,
  value: AddContractFormState[K],
) {
  setForm((prev) => ({ ...prev, [key]: value }));
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-navy whitespace-pre-wrap">
        {value.trim() ? value : "—"}
      </dd>
    </div>
  );
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function normalizeServiceFee(value: string) {
  const cleaned = value.replace(/[^0-9.]/g, "");
  if (!cleaned) return undefined;
  const asNumber = Number(cleaned);
  if (Number.isNaN(asNumber)) return undefined;
  return asNumber.toFixed(2);
}

function formatDisplayDate(value: string) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function AddContractWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AddContractFormState>(initialAddContractForm);
  const [submitting, setSubmitting] = useState(false);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [clientsLoaded, setClientsLoaded] = useState(false);

  const clientOptions = useMemo(
    () =>
      clients.map((client) => ({
        value: client.id,
        label: client.name,
      })),
    [clients],
  );

  useEffect(() => {
    void listClients()
      .then((rows) => {
        setClients(rows);
      })
      .catch(() => {
        setClients([]);
        toast.error(
          "Unable to load clients",
          "Create a client company first, then try again.",
        );
      })
      .finally(() => {
        setClientsLoaded(true);
      });
  }, []);

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (!form.clientId) {
        return "Select the client company for this contract.";
      }
      if (!form.title.trim() || form.title.trim().length < 2) {
        return "Enter a contract title (at least 2 characters).";
      }
      if (!form.contractType) {
        return "Select a contract type.";
      }
      if (!form.status) {
        return "Select a contract status.";
      }
    }
    if (current === 2) {
      if (!form.startDate) {
        return "Select a start date.";
      }
      if (form.endDate && form.endDate < form.startDate) {
        return "End date must be on or after the start date.";
      }
      if (form.renewalDate && form.startDate && form.renewalDate < form.startDate) {
        return "Renewal date must be on or after the start date.";
      }
      if (form.employeeCount.trim()) {
        const count = Number(form.employeeCount);
        if (!Number.isInteger(count) || count < 0) {
          return "Employee count must be a whole number of 0 or more.";
        }
      }
      if (form.serviceFee.trim() && !normalizeServiceFee(form.serviceFee)) {
        return "Enter a valid service fee amount.";
      }
    }
    return null;
  }

  function goNext() {
    const error = validateStep(step);
    if (error) {
      toast.error("Missing details", error);
      return;
    }
    setStep((value) => Math.min(3, value + 1));
  }

  function goBack() {
    setStep((value) => Math.max(1, value - 1));
  }

  function selectStep(next: number) {
    if (next <= step) {
      setStep(next);
      return;
    }
    for (let i = 1; i < next; i += 1) {
      const error = validateStep(i);
      if (error) {
        toast.error("Complete earlier steps", error);
        setStep(i);
        return;
      }
    }
    setStep(next);
  }

  function setClient(clientId: string) {
    const match = clientOptions.find((option) => option.value === clientId);
    setForm((prev) => ({
      ...prev,
      clientId,
      clientName: match?.label ?? "",
    }));
  }

  async function submitContract(event?: FormEvent) {
    event?.preventDefault();
    const error = validateStep(1) || validateStep(2);
    if (error) {
      toast.error("Cannot create contract", error);
      return;
    }

    if (!isUuid(form.clientId)) {
      toast.error(
        "Client required",
        "Select a client company from your live client list, or create the client first.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const fee = normalizeServiceFee(form.serviceFee);
      const employeeCount = form.employeeCount.trim()
        ? Number(form.employeeCount)
        : undefined;

      const contract = await createContract(form.clientId, {
        title: form.title.trim(),
        contractType: form.contractType || undefined,
        status: toApiContractStatus(form.status),
        startDate: form.startDate,
        endDate: form.endDate || undefined,
        renewalDate: form.renewalDate || undefined,
        employeeCount,
        serviceFee: fee,
        billingCurrency: form.billingCurrency || undefined,
        paymentTerms: form.paymentTerms || undefined,
        notes: form.notes.trim() || undefined,
      });

      toast.success(
        "Contract created",
        `${contract.title} for ${form.clientName || "the client"} is ready.`,
      );
      router.push("/contracts-deployments");
    } catch (err) {
      toast.error(
        "Create failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          Add Contract
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Create a client agreement that will underpin deployments and billing.
        </p>
      </div>

      <form
        onSubmit={submitContract}
        className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]"
      >
        <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <Stepper
            steps={addContractSteps}
            currentStep={step}
            onStepSelect={selectStep}
          />
        </aside>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
            {step === 1 ? (
              <section>
                <SectionIntro
                  eyebrow="Agreement"
                  title="Contract details"
                  description="Choose the client and capture the core identity of this contract."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <FieldLabel required>Client company</FieldLabel>
                    <CustomSelect
                      value={form.clientId}
                      onChange={setClient}
                      placeholder="Select client company"
                      options={clientOptions}
                    />
                    {clientsLoaded && clients.length === 0 ? (
                      <p className="mt-1.5 text-xs text-muted">
                        No client companies yet.{" "}
                        <Link
                          href="/clients/new"
                          className="font-semibold text-primary hover:underline"
                        >
                          Create a client
                        </Link>{" "}
                        first.
                      </p>
                    ) : null}
                  </div>
                  <div className="md:col-span-2">
                    <FieldInput
                      id="contractTitle"
                      label="Contract title"
                      required
                      value={form.title}
                      onChange={(v) => updateField(setForm, "title", v)}
                      placeholder="e.g. BrightPath Facilities Master Agreement"
                    />
                  </div>
                  <FieldSelect
                    label="Contract type"
                    required
                    value={form.contractType}
                    onChange={(v) => updateField(setForm, "contractType", v)}
                    options={contractTypeOptions}
                    placeholder="Select type"
                  />
                  <FieldSelect
                    label="Status"
                    required
                    value={form.status}
                    onChange={(v) =>
                      updateField(
                        setForm,
                        "status",
                        v as AddContractFormState["status"],
                      )
                    }
                    options={contractCreateStatusOptions}
                    placeholder="Select status"
                  />
                </div>
                <div className="mt-5">
                  <NoteCard>
                    Deployments can be linked after the contract is created.
                    Start with Draft if commercial terms are still being
                    finalised.
                  </NoteCard>
                </div>
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <SectionIntro
                  eyebrow="Commercial"
                  title="Terms & commercial"
                  description="Set the contract term, planned headcount, and billing details."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldInput
                    id="startDate"
                    label="Start date"
                    required
                    type="date"
                    value={form.startDate}
                    onChange={(v) => updateField(setForm, "startDate", v)}
                  />
                  <FieldInput
                    id="endDate"
                    label="End date"
                    type="date"
                    value={form.endDate}
                    onChange={(v) => updateField(setForm, "endDate", v)}
                  />
                  <FieldInput
                    id="renewalDate"
                    label="Renewal date"
                    type="date"
                    value={form.renewalDate}
                    onChange={(v) => updateField(setForm, "renewalDate", v)}
                  />
                  <FieldInput
                    id="employeeCount"
                    label="Contracted headcount"
                    type="number"
                    value={form.employeeCount}
                    onChange={(v) => updateField(setForm, "employeeCount", v)}
                    placeholder="e.g. 50"
                  />
                  <FieldInput
                    id="serviceFee"
                    label="Service fee"
                    value={form.serviceFee}
                    onChange={(v) => updateField(setForm, "serviceFee", v)}
                    placeholder="e.g. 5000000.00"
                  />
                  <FieldSelect
                    label="Billing currency"
                    value={form.billingCurrency}
                    onChange={(v) =>
                      updateField(
                        setForm,
                        "billingCurrency",
                        v as AddContractFormState["billingCurrency"],
                      )
                    }
                    options={billingCurrencyOptions}
                    placeholder="Select currency"
                  />
                  <FieldSelect
                    label="Payment terms"
                    value={form.paymentTerms}
                    onChange={(v) => updateField(setForm, "paymentTerms", v)}
                    options={paymentTermsOptions}
                    placeholder="Select payment terms"
                  />
                  <div className="md:col-span-2">
                    <FieldTextarea
                      id="notes"
                      label="Notes"
                      value={form.notes}
                      onChange={(v) => updateField(setForm, "notes", v)}
                      placeholder="Optional commercial or operational notes"
                    />
                  </div>
                </div>
              </section>
            ) : null}

            {step === 3 ? (
              <section>
                <SectionIntro
                  eyebrow="Confirm"
                  title="Review and create"
                  description="Check the details below, then create the contract."
                />
                <div className="space-y-5">
                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Contract
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow
                        label="Client company"
                        value={form.clientName || form.clientId}
                      />
                      <ReviewRow label="Title" value={form.title} />
                      <ReviewRow label="Type" value={form.contractType} />
                      <ReviewRow label="Status" value={form.status} />
                    </dl>
                  </div>
                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Terms & commercial
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow
                        label="Start date"
                        value={formatDisplayDate(form.startDate)}
                      />
                      <ReviewRow
                        label="End date"
                        value={formatDisplayDate(form.endDate)}
                      />
                      <ReviewRow
                        label="Renewal date"
                        value={formatDisplayDate(form.renewalDate)}
                      />
                      <ReviewRow
                        label="Headcount"
                        value={form.employeeCount}
                      />
                      <ReviewRow
                        label="Service fee"
                        value={
                          form.serviceFee
                            ? formatMoney(form.serviceFee, form.billingCurrency)
                            : ""
                        }
                      />
                      <ReviewRow
                        label="Payment terms"
                        value={form.paymentTerms}
                      />
                      <div className="sm:col-span-2">
                        <ReviewRow label="Notes" value={form.notes} />
                      </div>
                    </dl>
                  </div>
                </div>
              </section>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white px-5 py-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={goBack}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Back
                </button>
              ) : null}
              <Link
                href="/contracts-deployments"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:text-navy"
              >
                Cancel
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 sm:justify-end">
              {step < 3 ? (
                <button
                  type="button"
                  onClick={goNext}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
                >
                  {submitting ? "Creating…" : "Create contract"}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
