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
  NoteCard,
  SectionIntro,
} from "@/components/clients/form-fields";
import { AddDepartmentStepper } from "@/components/org-structure/add-department-stepper";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  departmentScopeOptions,
  initialAddDepartmentForm,
  type AddDepartmentFormState,
} from "@/lib/add-department-options";
import { createDepartment, listClients, type ApiClient } from "@/lib/api";
import { demoClients } from "@/lib/demo-clients";
import { toast } from "@/lib/toast";

function updateField<K extends keyof AddDepartmentFormState>(
  setForm: Dispatch<SetStateAction<AddDepartmentFormState>>,
  key: K,
  value: AddDepartmentFormState[K],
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

export function AddDepartmentWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AddDepartmentFormState>(
    initialAddDepartmentForm,
  );
  const [submitting, setSubmitting] = useState(false);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [clientsFromApi, setClientsFromApi] = useState(false);

  const clientOptions = useMemo(() => {
    if (clientsFromApi && clients.length > 0) {
      return clients.map((client) => ({
        value: client.id,
        label: client.name,
      }));
    }
    return demoClients.map((client) => ({
      value: client.id,
      label: client.name,
    }));
  }, [clients, clientsFromApi]);

  useEffect(() => {
    void listClients()
      .then((rows) => {
        setClients(rows);
        setClientsFromApi(true);
      })
      .catch(() => {
        setClients([]);
        setClientsFromApi(false);
      });
  }, []);

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (!form.name.trim() || form.name.trim().length < 2) {
        return "Enter a department name (at least 2 characters).";
      }
      if (!form.scope) {
        return "Select whether this department is internal or client-side.";
      }
      if (form.scope === "Client" && !form.clientId) {
        return "Select the client company for this department.";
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
    setStep((value) => Math.min(2, value + 1));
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

  function setScope(scope: AddDepartmentFormState["scope"]) {
    setForm((prev) => ({
      ...prev,
      scope,
      clientId: scope === "Internal" ? "" : prev.clientId,
      clientName: scope === "Internal" ? "" : prev.clientName,
    }));
  }

  function setClient(clientId: string) {
    const match = clientOptions.find((option) => option.value === clientId);
    setForm((prev) => ({
      ...prev,
      clientId,
      clientName: match?.label ?? "",
    }));
  }

  async function submitDepartment(event?: FormEvent) {
    event?.preventDefault();
    const error = validateStep(1);
    if (error) {
      toast.error("Cannot create department", error);
      return;
    }

    if (form.scope === "Client" && !isUuid(form.clientId)) {
      toast.error(
        "Client required",
        "Select a client company from your live client list, or create the client first.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const department = await createDepartment({
        name: form.name.trim(),
        code: form.code.trim() || undefined,
        clientId:
          form.scope === "Client" && form.clientId ? form.clientId : undefined,
      });

      toast.success(
        "Department created",
        `${department.name} (${department.code}) is ready for deployments.`,
      );
      router.push("/departments-locations");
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
          Add Department
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Create an internal department or a client-side department for
          workforce assignment.
        </p>
      </div>

      <form
        onSubmit={submitDepartment}
        className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]"
      >
        <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <AddDepartmentStepper currentStep={step} onStepSelect={selectStep} />
        </aside>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
            {step === 1 ? (
              <section>
                <SectionIntro
                  eyebrow="Basics"
                  title="Department details"
                  description="Name the department and choose whether it belongs to your organisation or a client."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldInput
                    id="departmentName"
                    label="Department name"
                    required
                    value={form.name}
                    onChange={(v) => updateField(setForm, "name", v)}
                    placeholder="e.g. Operations or Security"
                  />
                  <FieldInput
                    id="departmentCode"
                    label="Department code"
                    value={form.code}
                    onChange={(v) => updateField(setForm, "code", v)}
                    placeholder="Auto-generated if left blank"
                  />
                  <FieldSelect
                    label="Scope"
                    required
                    value={form.scope}
                    onChange={(v) =>
                      setScope(v as AddDepartmentFormState["scope"])
                    }
                    options={departmentScopeOptions}
                    placeholder="Select scope"
                  />
                  {form.scope === "Client" ? (
                    <div>
                      <FieldLabel required>Client company</FieldLabel>
                      <CustomSelect
                        value={form.clientId}
                        onChange={setClient}
                        placeholder="Select client company"
                        options={clientOptions}
                      />
                      {!clientsFromApi ? (
                        <p className="mt-1.5 text-xs text-muted">
                          Showing demo clients. Create/select a live client to
                          save a client-scoped department via the API.
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex items-end md:col-span-1">
                      <NoteCard>
                        Internal departments organise your own company staff,
                        not client-site teams.
                      </NoteCard>
                    </div>
                  )}
                </div>
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <SectionIntro
                  eyebrow="Confirm"
                  title="Review and create"
                  description="Check the details below, then create the department."
                />
                <div className="rounded-xl border border-border bg-surface/60 p-5">
                  <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Department
                  </p>
                  <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                    <ReviewRow label="Name" value={form.name} />
                    <ReviewRow
                      label="Code"
                      value={form.code || "Auto-generated"}
                    />
                    <ReviewRow label="Scope" value={form.scope} />
                    <ReviewRow
                      label="Client company"
                      value={
                        form.scope === "Client"
                          ? form.clientName || form.clientId
                          : "Internal"
                      }
                    />
                  </dl>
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
                href="/departments-locations"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:text-navy"
              >
                Cancel
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 sm:justify-end">
              {step < 2 ? (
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
                  {submitting ? "Creating…" : "Create department"}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
