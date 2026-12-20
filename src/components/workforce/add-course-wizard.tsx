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
  FieldSelect,
  FieldTextarea,
  NoteCard,
  SectionIntro,
} from "@/components/clients/form-fields";
import { Stepper } from "@/components/ui/stepper";
import {
  addCourseSteps,
  courseAudienceOptions,
  coursePublishOptions,
  courseValidityOptions,
  courseYesNoOptions,
  initialAddCourseForm,
  type AddCourseFormState,
} from "@/lib/add-course-options";
import {
  courseDeliveryOptions,
  courseTypeOptions,
  saveCreatedCourse,
  type CourseDelivery,
  type CourseStatus,
  type CourseType,
} from "@/lib/demo-training";
import { listClients, type ApiClient } from "@/lib/api";
import { toast } from "@/lib/toast";

function updateField<K extends keyof AddCourseFormState>(
  setForm: Dispatch<SetStateAction<AddCourseFormState>>,
  key: K,
  value: AddCourseFormState[K],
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

function generateCourseCode(type: CourseType) {
  const prefix: Record<CourseType, string> = {
    Compliance: "CMP",
    Safety: "SAF",
    "Client induction": "IND",
    Skills: "SKL",
    Leadership: "LD",
  };
  const n = String(Math.floor(100 + Math.random() * 900));
  return `TRN-${prefix[type]}-${n}`;
}

export function AddCourseWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AddCourseFormState>(initialAddCourseForm);
  const [submitting, setSubmitting] = useState(false);
  const [clients, setClients] = useState<ApiClient[]>([]);

  useEffect(() => {
    let cancelled = false;
    void listClients()
      .then((rows) => {
        if (!cancelled) setClients(rows);
      })
      .catch(() => {
        if (!cancelled) setClients([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const clientOptions = useMemo(
    () => clients.map((client) => ({ value: client.name, label: client.name })),
    [clients],
  );

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (!form.title.trim() || form.title.trim().length < 3) {
        return "Enter a course title (at least 3 characters).";
      }
      if (!form.type) {
        return "Select a course type.";
      }
      if (!form.description.trim()) {
        return "Add a short description so supervisors know what this covers.";
      }
    }
    if (current === 2) {
      if (!form.delivery) {
        return "Select how this course is delivered.";
      }
      const hours = Number(form.durationHours);
      if (!Number.isFinite(hours) || hours <= 0 || hours > 80) {
        return "Enter duration in hours (greater than 0, up to 80).";
      }
      const mark = Number(form.passMark);
      if (!Number.isFinite(mark) || mark < 0 || mark > 100) {
        return "Pass mark must be between 0 and 100.";
      }
      if (!form.provider.trim()) {
        return "Enter the training provider.";
      }
      if (form.audience === "Client teams" && !form.clientName) {
        return "Select the client this induction or site course applies to.";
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

  function submitCourse(event?: FormEvent) {
    event?.preventDefault();
    const error = validateStep(1) || validateStep(2);
    if (error) {
      toast.error("Cannot create course", error);
      return;
    }

    const type = form.type as CourseType;
    const delivery = form.delivery as CourseDelivery;
    const code = form.code.trim() || generateCourseCode(type);
    const description =
      form.audience === "Client teams" && form.clientName
        ? `${form.description.trim()}\n\nApplies to ${form.clientName}.`
        : form.description.trim();

    setSubmitting(true);
    try {
      saveCreatedCourse({
        id: `c-custom-${Date.now()}`,
        code,
        title: form.title.trim(),
        type,
        delivery,
        durationHours: Number(form.durationHours),
        status: form.status,
        mandatory: form.mandatory === "Yes",
        provider: form.provider.trim(),
        description,
        enrolledCount: 0,
        completedCount: 0,
      });
      toast.success(
        "Course created",
        `${form.title.trim()} (${code}) is in the catalogue.`,
      );
      router.push("/training");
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
          Add Course
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Publish a compliance, safety, induction, or skills programme for
          internal staff and client sites.
        </p>
      </div>

      <form
        onSubmit={submitCourse}
        className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]"
      >
        <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
          <Stepper
            steps={addCourseSteps}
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
                  title="Course details"
                  description="Name the programme and explain what learners will cover."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <FieldInput
                      id="courseTitle"
                      label="Course title"
                      required
                      value={form.title}
                      onChange={(v) => updateField(setForm, "title", v)}
                      placeholder="e.g. HSE Level 2 or BrightPath site induction"
                    />
                  </div>
                  <FieldInput
                    id="courseCode"
                    label="Course code"
                    value={form.code}
                    onChange={(v) => updateField(setForm, "code", v)}
                    placeholder="Auto-generated if left blank"
                  />
                  <FieldSelect
                    label="Type"
                    required
                    value={form.type}
                    onChange={(v) =>
                      updateField(setForm, "type", v as CourseType)
                    }
                    options={courseTypeOptions}
                    placeholder="Select type"
                  />
                  <div className="md:col-span-2">
                    <FieldTextarea
                      id="courseDescription"
                      label="Description"
                      required
                      value={form.description}
                      onChange={(v) => updateField(setForm, "description", v)}
                      placeholder="What this course covers, and who it is for"
                    />
                  </div>
                </div>
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <SectionIntro
                  eyebrow="Delivery"
                  title="Format, duration, and rules"
                  description="Set how people take this course and whether it is mandatory."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldSelect
                    label="Delivery"
                    required
                    value={form.delivery}
                    onChange={(v) =>
                      updateField(setForm, "delivery", v as CourseDelivery)
                    }
                    options={courseDeliveryOptions}
                    placeholder="Select delivery"
                  />
                  <FieldInput
                    id="durationHours"
                    label="Duration (hours)"
                    required
                    type="number"
                    value={form.durationHours}
                    onChange={(v) => updateField(setForm, "durationHours", v)}
                    placeholder="e.g. 8"
                  />
                  <FieldSelect
                    label="Mandatory"
                    required
                    value={form.mandatory}
                    onChange={(v) =>
                      updateField(
                        setForm,
                        "mandatory",
                        v as AddCourseFormState["mandatory"],
                      )
                    }
                    options={courseYesNoOptions}
                  />
                  <FieldSelect
                    label="Issues certificate"
                    value={form.issuesCertificate}
                    onChange={(v) =>
                      updateField(
                        setForm,
                        "issuesCertificate",
                        v as AddCourseFormState["issuesCertificate"],
                      )
                    }
                    options={courseYesNoOptions}
                  />
                  <FieldInput
                    id="passMark"
                    label="Pass mark (%)"
                    type="number"
                    value={form.passMark}
                    onChange={(v) => updateField(setForm, "passMark", v)}
                    placeholder="70"
                  />
                  <FieldSelect
                    label="Validity"
                    value={form.validity}
                    onChange={(v) =>
                      updateField(
                        setForm,
                        "validity",
                        v as AddCourseFormState["validity"],
                      )
                    }
                    options={courseValidityOptions}
                  />
                  <FieldInput
                    id="provider"
                    label="Provider"
                    required
                    value={form.provider}
                    onChange={(v) => updateField(setForm, "provider", v)}
                    placeholder="WorkVale Academy"
                  />
                  <FieldSelect
                    label="Audience"
                    required
                    value={form.audience}
                    onChange={(v) =>
                      updateField(
                        setForm,
                        "audience",
                        v as AddCourseFormState["audience"],
                      )
                    }
                    options={courseAudienceOptions}
                  />
                  {form.audience === "Client teams" ? (
                    <div>
                      <FieldSelect
                        label="Client company"
                        required
                        value={form.clientName}
                        onChange={(v) => updateField(setForm, "clientName", v)}
                        options={clientOptions.map((row) => row.label)}
                        placeholder="Select client"
                      />
                    </div>
                  ) : (
                    <NoteCard>
                      Use client teams for site inductions that only apply to
                      people deployed at that client.
                    </NoteCard>
                  )}
                  <FieldSelect
                    label="Catalogue status"
                    required
                    value={form.status}
                    onChange={(v) =>
                      updateField(setForm, "status", v as CourseStatus)
                    }
                    options={coursePublishOptions}
                  />
                </div>
              </section>
            ) : null}

            {step === 3 ? (
              <section>
                <SectionIntro
                  eyebrow="Confirm"
                  title="Review and create"
                  description="Check the details below, then add this course to the catalogue."
                />
                <div className="space-y-4">
                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Course
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow label="Title" value={form.title} />
                      <ReviewRow
                        label="Code"
                        value={form.code || "Auto-generated"}
                      />
                      <ReviewRow label="Type" value={form.type} />
                      <ReviewRow label="Status" value={form.status} />
                      <ReviewRow
                        label="Description"
                        value={form.description}
                      />
                    </dl>
                  </div>
                  <div className="rounded-xl border border-border bg-surface/60 p-5">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Delivery & rules
                    </p>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                      <ReviewRow label="Delivery" value={form.delivery} />
                      <ReviewRow
                        label="Duration"
                        value={`${form.durationHours} hours`}
                      />
                      <ReviewRow label="Mandatory" value={form.mandatory} />
                      <ReviewRow
                        label="Certificate"
                        value={form.issuesCertificate}
                      />
                      <ReviewRow
                        label="Pass mark"
                        value={`${form.passMark}%`}
                      />
                      <ReviewRow label="Validity" value={form.validity} />
                      <ReviewRow label="Provider" value={form.provider} />
                      <ReviewRow
                        label="Audience"
                        value={
                          form.audience === "Client teams"
                            ? `${form.audience} · ${form.clientName || "—"}`
                            : form.audience
                        }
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
                href="/training"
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
                  {submitting ? "Creating…" : "Create course"}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
