"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Dispatch,
  FormEvent,
  SetStateAction,
  useState,
} from "react";
import { Stepper } from "@/components/ui/stepper";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
  NoteCard,
  SectionIntro,
} from "@/components/clients/form-fields";
import {
  addClientSteps,
  clientIndustryOptions,
  clientStatusOptions,
  initialAddClientForm,
  type AddClientFormState,
} from "@/lib/add-client-options";
import {
  addClientContact,
  createClient,
  type ApiClientStatus,
} from "@/lib/api";
import { toast } from "@/lib/toast";

function updateField<K extends keyof AddClientFormState>(
  setForm: Dispatch<SetStateAction<AddClientFormState>>,
  key: K,
  value: AddClientFormState[K],
) {
  setForm((prev) => ({ ...prev, [key]: value }));
}

function toApiStatus(status: AddClientFormState["status"]): ApiClientStatus {
  return status.toLowerCase() as ApiClientStatus;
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

export function AddClientWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AddClientFormState>(initialAddClientForm);
  const [submitting, setSubmitting] = useState(false);

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (!form.name.trim() || form.name.trim().length < 2) {
        return "Enter a client company name (at least 2 characters).";
      }
      if (!form.industry) {
        return "Select an industry.";
      }
      if (!form.status) {
        return "Select a client status.";
      }
    }
    if (current === 2) {
      if (!form.contactFirstName.trim() || !form.contactLastName.trim()) {
        return "Enter the primary contact’s first and last name.";
      }
      if (form.contactEmail.trim()) {
        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          form.contactEmail.trim(),
        );
        if (!emailOk) {
          return "Enter a valid contact email address.";
        }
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

  async function submitClient(event?: FormEvent) {
    event?.preventDefault();
    const error = validateStep(1) || validateStep(2);
    if (error) {
      toast.error("Cannot create client", error);
      return;
    }

    setSubmitting(true);
    try {
      const client = await createClient({
        name: form.name.trim(),
        industry: form.industry || undefined,
        registrationNumber: form.registrationNumber.trim() || undefined,
        billingAddress: form.billingAddress.trim() || undefined,
        operationalAddress: form.operationalAddress.trim() || undefined,
        status: toApiStatus(form.status),
        notes: form.notes.trim() || undefined,
      });

      await addClientContact(client.id, {
        firstName: form.contactFirstName.trim(),
        lastName: form.contactLastName.trim(),
        email: form.contactEmail.trim() || undefined,
        phone: form.contactPhone.trim() || undefined,
        title: form.contactTitle.trim() || undefined,
        isPrimary: true,
        isSupervisor: form.contactIsSupervisor,
      });

      toast.success(
        "Client created",
        `${client.name} and primary contact were saved.`,
      );
      router.push(`/clients/${encodeURIComponent(client.id)}`);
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
          Add Client Company
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Register a business you serve and add its primary contact.
        </p>
      </div>

      <form
        onSubmit={submitClient}
        className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]"
      >
        <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <Stepper
            steps={addClientSteps}
            currentStep={step}
            onStepSelect={selectStep}
          />
        </aside>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
            {step === 1 ? (
              <section>
                <SectionIntro
                  eyebrow="Client profile"
                  title="Client company details"
                  description="Capture the official name, industry, status, and addresses for this client."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldInput
                    id="clientName"
                    label="Client company name"
                    required
                    value={form.name}
                    onChange={(v) => updateField(setForm, "name", v)}
                    placeholder="Enter client company name"
                  />
                  <FieldSelect
                    label="Industry"
                    required
                    value={form.industry}
                    onChange={(v) => updateField(setForm, "industry", v)}
                    options={clientIndustryOptions}
                    placeholder="Select industry"
                  />
                  <FieldInput
                    id="registrationNumber"
                    label="Registration number"
                    value={form.registrationNumber}
                    onChange={(v) =>
                      updateField(setForm, "registrationNumber", v)
                    }
                    placeholder="CAC or equivalent (optional)"
                  />
                  <FieldSelect
                    label="Status"
                    required
                    value={form.status}
                    onChange={(v) =>
                      updateField(
                        setForm,
                        "status",
                        v as AddClientFormState["status"],
                      )
                    }
                    options={clientStatusOptions}
                    placeholder="Select status"
                  />
                  <div className="md:col-span-2">
                    <FieldTextarea
                      id="billingAddress"
                      label="Billing address"
                      value={form.billingAddress}
                      onChange={(v) =>
                        updateField(setForm, "billingAddress", v)
                      }
                      placeholder="Address used for invoices and billing"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <FieldTextarea
                      id="operationalAddress"
                      label="Operational address"
                      value={form.operationalAddress}
                      onChange={(v) =>
                        updateField(setForm, "operationalAddress", v)
                      }
                      placeholder="Primary site or HQ where work happens"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <FieldTextarea
                      id="notes"
                      label="Internal notes"
                      value={form.notes}
                      onChange={(v) => updateField(setForm, "notes", v)}
                      placeholder="Optional notes for your team"
                    />
                  </div>
                </div>
                <div className="mt-5">
                  <NoteCard>
                    Contracts and deployed workforce can be linked after the
                    client company is created.
                  </NoteCard>
                </div>
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <SectionIntro
                  eyebrow="Contact"
                  title="Primary contact"
                  description="Who should your team reach first at this client company?"
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldInput
                    id="contactFirstName"
                    label="First name"
                    required
                    value={form.contactFirstName}
                    onChange={(v) =>
                      updateField(setForm, "contactFirstName", v)
                    }
                    placeholder="First name"
                  />
                  <FieldInput
                    id="contactLastName"
                    label="Last name"
                    required
                    value={form.contactLastName}
                    onChange={(v) =>
                      updateField(setForm, "contactLastName", v)
                    }
                    placeholder="Last name"
                  />
                  <FieldInput
                    id="contactEmail"
                    label="Email"
                    type="email"
                    value={form.contactEmail}
                    onChange={(v) => updateField(setForm, "contactEmail", v)}
                    placeholder="name@client.com"
                  />
                  <FieldInput
                    id="contactPhone"
                    label="Phone"
                    value={form.contactPhone}
                    onChange={(v) => updateField(setForm, "contactPhone", v)}
                    placeholder="+234…"
                  />
                  <FieldInput
                    id="contactTitle"
                    label="Job title"
                    value={form.contactTitle}
                    onChange={(v) => updateField(setForm, "contactTitle", v)}
                    placeholder="e.g. Facilities Manager"
                  />
                  <div className="flex items-end">
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 text-sm text-navy">
                      <input
                        type="checkbox"
                        checked={form.contactIsSupervisor}
                        onChange={(event) =>
                          updateField(
                            setForm,
                            "contactIsSupervisor",
                            event.target.checked,
                          )
                        }
                        className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                      />
                      <span>
                        <span className="font-semibold">Site supervisor</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          Marks this contact as a supervisor on site
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              </section>
            ) : null}

            {step === 3 ? (
              <section>
                <SectionIntro
                  eyebrow="Confirm"
                  title="Review and create"
                  description="Check the details below, then create the client company."
                />
                <div className="space-y-5">
                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Client company
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow label="Name" value={form.name} />
                      <ReviewRow label="Industry" value={form.industry} />
                      <ReviewRow
                        label="Registration number"
                        value={form.registrationNumber}
                      />
                      <ReviewRow label="Status" value={form.status} />
                      <ReviewRow
                        label="Billing address"
                        value={form.billingAddress}
                      />
                      <ReviewRow
                        label="Operational address"
                        value={form.operationalAddress}
                      />
                      <div className="sm:col-span-2">
                        <ReviewRow label="Notes" value={form.notes} />
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Primary contact
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow
                        label="Name"
                        value={`${form.contactFirstName} ${form.contactLastName}`.trim()}
                      />
                      <ReviewRow label="Title" value={form.contactTitle} />
                      <ReviewRow label="Email" value={form.contactEmail} />
                      <ReviewRow label="Phone" value={form.contactPhone} />
                      <ReviewRow
                        label="Site supervisor"
                        value={form.contactIsSupervisor ? "Yes" : "No"}
                      />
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
                href="/clients"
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
                  {submitting ? "Creating…" : "Create client company"}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
