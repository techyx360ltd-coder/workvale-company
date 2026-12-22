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
  FieldRichText,
  RichTextContent,
  isRichTextEmpty,
} from "@/components/ui/rich-text-editor";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
  NoteCard,
  SectionIntro,
} from "@/components/clients/form-fields";
import { Stepper } from "@/components/ui/stepper";
import {
  addVacancySteps,
  formFromVacancy,
  initialAddVacancyForm,
  vacancyPublishOptions,
  type AddVacancyFormState,
} from "@/lib/add-vacancy-options";
import {
  createVacancy,
  listClients,
  listOrgUsers,
  updateVacancy,
  type ApiClient,
} from "@/lib/api";
import {
  vacancyEmploymentOptions,
  vacancyStatusOptions,
  type JobVacancy,
  type VacancyEmploymentType,
  type VacancyStatus,
} from "@/lib/demo-vacancies";
import { toast } from "@/lib/toast";
import {
  toApiEmploymentType,
  toApiVacancyStatus,
} from "@/lib/vacancy-map";

function updateField<K extends keyof AddVacancyFormState>(
  setForm: Dispatch<SetStateAction<AddVacancyFormState>>,
  key: K,
  value: AddVacancyFormState[K],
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

function formatNaira(value: string) {
  const amount = Number(value.replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return "";
  return `₦${amount.toLocaleString("en-NG")}`;
}

function formatSalary(min: string, max: string) {
  const low = formatNaira(min);
  const high = formatNaira(max);
  if (low && high) return `${low} – ${high} / month`;
  if (low) return `${low} / month`;
  if (high) return `${high} / month`;
  return "Not specified";
}

function formatDateLabel(iso: string) {
  if (!iso) return "Not set";
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, day ?? 1);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function AddVacancyWizard({ vacancy }: { vacancy?: JobVacancy | null }) {
  const router = useRouter();
  const isEdit = Boolean(vacancy);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AddVacancyFormState>(() =>
    vacancy ? formFromVacancy(vacancy) : initialAddVacancyForm,
  );
  const [submitting, setSubmitting] = useState(false);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [recruiterNames, setRecruiterNames] = useState<string[]>([]);

  useEffect(() => {
    if (!form.clientName || form.clientId || clients.length === 0) return;
    const match = clients.find((client) => client.name === form.clientName);
    if (match) {
      setForm((prev) => ({ ...prev, clientId: match.id }));
    }
  }, [clients, form.clientId, form.clientName]);

  useEffect(() => {
    let cancelled = false;
    async function loadLookups() {
      const [clientRows, users] = await Promise.all([
        listClients().catch(() => [] as ApiClient[]),
        listOrgUsers().catch(() => []),
      ]);
      if (cancelled) return;
      setClients(clientRows);
      const names = users
        .map((user) =>
          [user.firstName, user.lastName].filter(Boolean).join(" ").trim(),
        )
        .filter(Boolean);
      const unique = Array.from(
        new Set([...names, form.recruiter].filter(Boolean)),
      );
      setRecruiterNames(unique);
    }
    void loadLookups();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recruiterOptions = useMemo(() => {
    const names = [...recruiterNames];
    if (form.recruiter && !names.includes(form.recruiter)) {
      return [...names, form.recruiter];
    }
    return names;
  }, [form.recruiter, recruiterNames]);
  const statusOptions = isEdit ? vacancyStatusOptions : vacancyPublishOptions;

  const clientNames = useMemo(
    () => clients.map((client) => client.name),
    [clients],
  );

  function setEmploymentType(value: VacancyEmploymentType) {
    setForm((prev) => ({
      ...prev,
      employmentType: value,
      clientName: value === "Internal" ? "" : prev.clientName,
      clientId: value === "Internal" ? "" : prev.clientId,
    }));
  }

  function setClientName(name: string) {
    const match = clients.find((client) => client.name === name);
    setForm((prev) => ({
      ...prev,
      clientName: name,
      clientId: match?.id ?? "",
    }));
  }

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (!form.title.trim() || form.title.trim().length < 3) {
        return "Enter a job title (at least 3 characters).";
      }
      if (!form.department.trim()) {
        return "Enter a department (for example Security or Logistics).";
      }
      if (isRichTextEmpty(form.summary)) {
        return "Add a short summary of the role.";
      }
    }
    if (current === 2) {
      if (form.employmentType === "Outsourced" && !form.clientName) {
        return "Select the client this vacancy is hiring for.";
      }
      if (!form.workLocation.trim()) {
        return "Enter the work location or site.";
      }
      const openings = Number(form.openings);
      if (!Number.isInteger(openings) || openings < 1 || openings > 500) {
        return "Enter the number of openings (1 to 500).";
      }
      const min = Number(form.salaryMin.replace(/,/g, ""));
      const max = Number(form.salaryMax.replace(/,/g, ""));
      if (form.salaryMin && (!Number.isFinite(min) || min < 0)) {
        return "Enter a valid minimum salary, or leave it blank.";
      }
      if (form.salaryMax && (!Number.isFinite(max) || max < 0)) {
        return "Enter a valid maximum salary, or leave it blank.";
      }
      if (form.salaryMin && form.salaryMax && min > max) {
        return "Maximum salary must be greater than or equal to the minimum.";
      }
      if (!form.recruiter) {
        return "Select a recruiter.";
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

  function submitVacancy(event?: FormEvent) {
    event?.preventDefault();
    const error = validateStep(1) || validateStep(2);
    if (error) {
      toast.error(
        isEdit ? "Cannot update vacancy" : "Cannot create vacancy",
        error,
      );
      return;
    }

    const salaryMin = form.salaryMin.trim()
      ? Number(form.salaryMin.replace(/,/g, ""))
      : null;
    const salaryMax = form.salaryMax.trim()
      ? Number(form.salaryMax.replace(/,/g, ""))
      : null;
    const payload = {
      title: form.title.trim(),
      reference: form.reference.trim() || undefined,
      department: form.department.trim(),
      workLocation: form.workLocation.trim(),
      employmentType: toApiEmploymentType(form.employmentType),
      clientId:
        form.employmentType === "Outsourced" ? form.clientId || undefined : null,
      status: toApiVacancyStatus(form.status),
      openings: Number(form.openings),
      recruiter: form.recruiter,
      closeAt: form.closeDate || null,
      salaryMin,
      salaryMax,
      summary: form.summary.trim(),
      requirements:
        form.requirements.trim() ||
        "To be confirmed with hiring manager.",
    };

    setSubmitting(true);
    void (async () => {
      try {
        const saved = vacancy
          ? await updateVacancy(vacancy.id, payload)
          : await createVacancy(payload);
        toast.success(
          isEdit ? "Vacancy updated" : "Vacancy created",
          `${saved.title} (${saved.reference}) is on the vacancies list.`,
        );
        router.push("/job-vacancies");
      } catch (err) {
        toast.error(
          isEdit ? "Update failed" : "Create failed",
          err instanceof Error ? err.message : "Please try again.",
        );
      } finally {
        setSubmitting(false);
      }
    })();
  }

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
          {isEdit ? "Edit Vacancy" : "Add Vacancy"}
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          {isEdit
            ? "Update the role, client assignment, slots, and hiring status."
            : "Open a role for a client site or an internal team, then track it on Job Vacancies."}
        </p>
      </div>

      <form
        onSubmit={submitVacancy}
        className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]"
      >
        <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <Stepper
            steps={addVacancySteps}
            currentStep={step}
            onStepSelect={selectStep}
          />
        </aside>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
            {step === 1 ? (
              <section>
                <SectionIntro
                  eyebrow="Basics"
                  title="Role details"
                  description="Name the vacancy and describe who you are hiring."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <FieldInput
                      id="vacancyTitle"
                      label="Job title"
                      required
                      value={form.title}
                      onChange={(v) => updateField(setForm, "title", v)}
                      placeholder="e.g. Security Officer or Recruitment Specialist"
                    />
                  </div>
                  <FieldInput
                    id="vacancyReference"
                    label="Reference"
                    value={form.reference}
                    onChange={(v) => updateField(setForm, "reference", v)}
                    placeholder="Auto-generated if left blank"
                  />
                  <FieldInput
                    id="vacancyDepartment"
                    label="Department"
                    required
                    value={form.department}
                    onChange={(v) => updateField(setForm, "department", v)}
                    placeholder="e.g. Security or Talent Acquisition"
                  />
                  <FieldSelect
                    label="Employment type"
                    required
                    value={form.employmentType}
                    onChange={(v) =>
                      setEmploymentType(v as VacancyEmploymentType)
                    }
                    options={vacancyEmploymentOptions}
                  />
                  <div className="md:col-span-2">
                    <FieldRichText
                      id="vacancySummary"
                      label="Summary"
                      required
                      value={form.summary}
                      onChange={(v) => updateField(setForm, "summary", v)}
                      placeholder="What the role covers and where people will work"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <FieldRichText
                      id="vacancyRequirements"
                      label="Requirements"
                      value={form.requirements}
                      onChange={(v) =>
                        updateField(setForm, "requirements", v)
                      }
                      placeholder="Education, experience, licences, shift pattern"
                    />
                  </div>
                </div>
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <SectionIntro
                  eyebrow="Hiring"
                  title="Assignment, slots, and pay"
                  description="Set the client or internal scope, how many people you need, and the recruiter."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  {form.employmentType === "Outsourced" ? (
                    <FieldSelect
                      label="Client company"
                      required
                      value={form.clientName}
                      onChange={setClientName}
                      options={clientNames}
                      placeholder="Select client"
                    />
                  ) : (
                    <NoteCard>
                      Internal vacancies hire onto your own payroll, not a
                      client deployment.
                    </NoteCard>
                  )}
                  <FieldInput
                    id="workLocation"
                    label="Work location"
                    required
                    value={form.workLocation}
                    onChange={(v) => updateField(setForm, "workLocation", v)}
                    placeholder="e.g. Victoria Island Site or Lagos HQ"
                  />
                  <FieldInput
                    id="openings"
                    label="Openings"
                    required
                    type="number"
                    value={form.openings}
                    onChange={(v) => updateField(setForm, "openings", v)}
                    placeholder="1"
                  />
                  <FieldSelect
                    label="Recruiter"
                    required
                    value={form.recruiter}
                    onChange={(v) => updateField(setForm, "recruiter", v)}
                    options={recruiterOptions}
                  />
                  <FieldInput
                    id="salaryMin"
                    label="Salary min (monthly ₦)"
                    type="number"
                    value={form.salaryMin}
                    onChange={(v) => updateField(setForm, "salaryMin", v)}
                    placeholder="e.g. 95000"
                  />
                  <FieldInput
                    id="salaryMax"
                    label="Salary max (monthly ₦)"
                    type="number"
                    value={form.salaryMax}
                    onChange={(v) => updateField(setForm, "salaryMax", v)}
                    placeholder="e.g. 110000"
                  />
                  <FieldInput
                    id="closeDate"
                    label="Close date"
                    type="date"
                    value={form.closeDate}
                    onChange={(v) => updateField(setForm, "closeDate", v)}
                  />
                  <FieldSelect
                    label="Status"
                    required
                    value={form.status}
                    onChange={(v) =>
                      updateField(setForm, "status", v as VacancyStatus)
                    }
                    options={statusOptions}
                    hint={
                      isEdit
                        ? "Use Open to publish, or later statuses as hiring progresses."
                        : "Draft stays unpublished. Open appears as an active vacancy."
                    }
                  />
                </div>
              </section>
            ) : null}

            {step === 3 ? (
              <section>
                <SectionIntro
                  eyebrow="Confirm"
                  title={isEdit ? "Review and save" : "Review and create"}
                  description={
                    isEdit
                      ? "Check the details below, then save this vacancy."
                      : "Check the details below, then add this vacancy to the list."
                  }
                />
                <div className="space-y-4">
                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Role
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow label="Title" value={form.title} />
                      <ReviewRow
                        label="Reference"
                        value={form.reference || "Auto-generated"}
                      />
                      <ReviewRow label="Department" value={form.department} />
                      <ReviewRow
                        label="Employment type"
                        value={form.employmentType}
                      />
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-medium text-muted">
                          Summary
                        </dt>
                        <dd className="mt-1">
                          <RichTextContent value={form.summary} />
                        </dd>
                      </div>
                      {!isRichTextEmpty(form.requirements) ? (
                        <div className="sm:col-span-2">
                          <dt className="text-xs font-medium text-muted">
                            Requirements
                          </dt>
                          <dd className="mt-1">
                            <RichTextContent value={form.requirements} />
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  </div>
                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Assignment & hiring
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow
                        label="Client / scope"
                        value={
                          form.employmentType === "Outsourced"
                            ? form.clientName
                            : "Internal"
                        }
                      />
                      <ReviewRow
                        label="Work location"
                        value={form.workLocation}
                      />
                      <ReviewRow label="Openings" value={form.openings} />
                      <ReviewRow label="Recruiter" value={form.recruiter} />
                      <ReviewRow
                        label="Salary"
                        value={formatSalary(form.salaryMin, form.salaryMax)}
                      />
                      <ReviewRow
                        label="Close date"
                        value={formatDateLabel(form.closeDate)}
                      />
                      <ReviewRow label="Status" value={form.status} />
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
                href="/job-vacancies"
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
                  {submitting
                    ? isEdit
                      ? "Saving…"
                      : "Creating…"
                    : isEdit
                      ? "Save vacancy"
                      : "Create vacancy"}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
