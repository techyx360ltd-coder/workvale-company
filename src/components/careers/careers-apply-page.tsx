"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  applyToVacancy,
  formatCareersSalary,
  getCareersVacancy,
  type CareersCompany,
  type CareersVacancy,
} from "@/lib/api/careers";
import { toast } from "@/lib/toast";
import {
  Badge,
  CareersMessage,
  CareersShell,
  CareersSkeleton,
  Container,
  HeroBackdrop,
  Icon,
  MetaItem,
  useCareersBasePath,
} from "./careers-shell";

const MAX_CV_BYTES = 5 * 1024 * 1024;
const CV_EXTENSIONS = [".pdf", ".doc", ".docx"];
const NAME_MAX = 160;
const EMAIL_MAX = 200;
// Two or more words, letters only, with optional single hyphens, apostrophes or dots inside a word.
const NAME_PATTERN = /^\p{L}+(?:['’.-]?\p{L}+)*(?:\s\p{L}+(?:['’.-]?\p{L}+)*)+$/u;
const EMAIL_PATTERN =
  /^[a-z0-9](?:[a-z0-9._%+-]*[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
// Nigerian mobile numbers (0803..., +234803..., 234803...) or international numbers in E.164-style.
const NG_MOBILE_PATTERN = /^(?:\+?234|0)[789]\d{9}$/;
const INTERNATIONAL_PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;

function validateName(raw: string): string | null {
  const value = raw.trim().replace(/\s+/g, " ");
  if (!value) return "Enter your full name.";
  if (value.length > NAME_MAX) return "Name is too long.";
  if (!NAME_PATTERN.test(value)) {
    return "Enter your first and last name, using letters only.";
  }
  return null;
}

function validateEmail(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Enter your email address.";
  if (value.length > EMAIL_MAX) return "Email address is too long.";
  if (value.includes("..") || !EMAIL_PATTERN.test(value)) {
    return "Enter a valid email, like name@example.com.";
  }
  return null;
}

function validatePhone(raw: string): string | null {
  // Spaces, dashes, dots and brackets are fine: 0803 123 4567, (0803) 123-4567, etc.
  const value = raw.replace(/[\s().-]/g, "");
  if (!value) return "Enter your phone number.";
  if (NG_MOBILE_PATTERN.test(value) || INTERNATIONAL_PHONE_PATTERN.test(value)) {
    return null;
  }
  return "Enter a valid mobile number, like 0803 123 4567 or +44 7700 900123.";
}
const COVER_LIMIT = 4000;

export function CareersApplyPage() {
  const { companySlug, vacancyId } = useParams<{
    companySlug: string;
    vacancyId: string;
  }>();
  const base = useCareersBasePath();
  const [company, setCompany] = useState<CareersCompany | null>(null);
  const [vacancy, setVacancy] = useState<CareersVacancy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittedTo, setSubmittedTo] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCareersVacancy(companySlug, vacancyId)
      .then((data) => {
        if (cancelled) return;
        setCompany(data.company);
        setVacancy(data.vacancy);
        document.title = `Apply for ${data.vacancy.title} at ${data.company.name}`;
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "This role is no longer accepting applications.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companySlug, vacancyId]);

  if (loading) {
    return (
      <CareersShell>
        <CareersSkeleton />
      </CareersShell>
    );
  }

  if (error || !company || !vacancy) {
    return (
      <CareersShell company={company}>
        <CareersMessage
          title="This role is closed"
          body={error ?? "This role is no longer accepting applications."}
          icon="briefcase"
          action={
            <Link
              href={`${base}/${companySlug}`}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--careers-accent)] px-6 text-sm font-semibold text-[var(--careers-on-accent)]"
            >
              See open roles
              <Icon name="arrow-right" />
            </Link>
          }
        />
      </CareersShell>
    );
  }

  const salary = formatCareersSalary(vacancy.salaryMin, vacancy.salaryMax);
  const roleHref = `${base}/${company.slug}/${vacancy.id}`;

  return (
    <CareersShell company={company}>
      <section className="relative overflow-hidden border-b border-border/70">
        <HeroBackdrop />
        <Container className="relative py-8 sm:py-12">
          <Link
            href={roleHref}
            className="group inline-flex items-center gap-2 text-[13px] font-semibold text-slate transition hover:text-navy"
          >
            <Icon
              name="arrow-left"
              className="size-4 transition-transform group-hover:-translate-x-0.5"
            />
            Back to role details
          </Link>

          <div className="mt-5 max-w-2xl animate-fade-up">
            <Badge>{vacancy.department}</Badge>
            <h1 className="mt-3 font-display text-3xl leading-[1.12] font-bold tracking-tight text-navy sm:text-4xl">
              Apply for {vacancy.title}
            </h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
              <MetaItem icon="briefcase">{company.name}</MetaItem>
              <MetaItem icon="pin">{vacancy.workLocation}</MetaItem>
              {salary ? <MetaItem icon="cash">{salary}</MetaItem> : null}
            </div>
          </div>
        </Container>
      </section>

      <Container className="py-10 sm:py-14">
        <div className="mx-auto max-w-2xl">
          {submittedTo ? (
            <ApplicationSent company={company} vacancy={vacancy} />
          ) : (
            <ApplicationForm
              company={company}
              vacancy={vacancy}
              onSubmitted={(email) => {
                setSubmittedTo(email);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}
        </div>
      </Container>
    </CareersShell>
  );
}

export function CareersApplyModal({
  open,
  onClose,
  company,
  vacancy,
}: {
  open: boolean;
  onClose: () => void;
  company: CareersCompany;
  vacancy: CareersVacancy;
}) {
  const [submittedTo, setSubmittedTo] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  function handleClose() {
    setSubmittedTo(null);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="careers-apply-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_24px_70px_rgba(5,28,61,0.22)] sm:max-h-[90vh] sm:rounded-3xl">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-surface/60 px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--careers-accent)] uppercase">
              {submittedTo ? "Application sent" : "Apply for this role"}
            </p>
            <h2
              id="careers-apply-modal-title"
              className="mt-0.5 truncate font-display text-xl font-bold text-navy sm:text-2xl"
            >
              {vacancy.title}
            </h2>
            <p className="mt-0.5 truncate text-[13px] text-slate">
              {company.name} · {vacancy.workLocation}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close application modal"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-white text-slate transition hover:border-navy/20 hover:text-navy"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>

        <div className="overflow-y-auto">
          {submittedTo ? (
            <ApplicationSent company={company} vacancy={vacancy} embedded />
          ) : (
            <ApplicationForm
              company={company}
              vacancy={vacancy}
              embedded
              onSubmitted={(email) => setSubmittedTo(email)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ApplicationForm({
  company,
  vacancy,
  embedded = false,
  onSubmitted,
}: {
  company: CareersCompany;
  vacancy: CareersVacancy;
  embedded?: boolean;
  onSubmitted: (email: string) => void;
}) {
  const { companySlug } = useParams<{ companySlug: string }>();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [website, setWebsite] = useState("");
  const [cv, setCv] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function clearError(field: string) {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
  }

  // Only checks fields the applicant has started filling in; empty fields wait for submit.
  function checkOnBlur(field: string, value: string, validate: (v: string) => string | null) {
    if (!value.trim()) return;
    setErrors((prev) => ({ ...prev, [field]: validate(value) ?? "" }));
  }

  function pickCv(file: File | null | undefined) {
    if (!file) return;
    const name = file.name.toLowerCase();
    if (!CV_EXTENSIONS.some((ext) => name.endsWith(ext))) {
      setErrors((prev) => ({ ...prev, cv: "Upload a PDF or Word document." }));
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      setErrors((prev) => ({ ...prev, cv: "Your CV must be 5MB or smaller." }));
      return;
    }
    clearError("cv");
    setCv(file);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    const nameError = validateName(fullName);
    const emailError = validateEmail(email);
    const phoneError = validatePhone(phone);
    if (nameError) next.fullName = nameError;
    if (emailError) next.email = emailError;
    if (phoneError) next.phone = phoneError;
    if (!cv) next.cv = "Attach your CV to continue.";
    setErrors(next);
    if (Object.keys(next).length > 0 || !cv) {
      toast.error("Check your details", "A few fields need your attention.");
      return;
    }

    setSubmitting(true);
    try {
      await applyToVacancy(companySlug, vacancy.id, {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        coverLetter: coverLetter.trim(),
        cv,
        website,
      });
      onSubmitted(email.trim());
    } catch (err) {
      toast.error(
        "Application not sent",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className={
        embedded
          ? "relative bg-white"
          : "relative overflow-hidden rounded-3xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.06)]"
      }
    >
      {!embedded ? (
        <div className="border-b border-border bg-surface/60 px-6 py-6 sm:px-8">
          <p className="text-[13px] font-semibold tracking-[0.14em] text-[var(--careers-accent)] uppercase">
            Application form
          </p>
          <p className="mt-1 text-[15px] text-slate">
            It only takes a couple of minutes. Fields marked * are required.
          </p>
        </div>
      ) : null}

      <div className={embedded ? "space-y-8 px-5 py-6 sm:px-7 sm:py-7" : "space-y-9 px-6 py-8 sm:px-8"}>
        <FormStep number={1} title="Your details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name *" error={errors.fullName} className="sm:col-span-2">
              <input
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  clearError("fullName");
                }}
                autoComplete="name"
                maxLength={NAME_MAX}
                onBlur={() => checkOnBlur("fullName", fullName, validateName)}
                placeholder="e.g. Adaeze Okafor"
                className={inputClass(errors.fullName)}
              />
            </Field>
            <Field label="Email address *" error={errors.email}>
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearError("email");
                }}
                autoComplete="email"
                maxLength={EMAIL_MAX}
                onBlur={() => checkOnBlur("email", email, validateEmail)}
                placeholder="you@example.com"
                className={inputClass(errors.email)}
              />
            </Field>
            <Field label="Phone number *" error={errors.phone}>
              <input
                type="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  clearError("phone");
                }}
                autoComplete="tel"
                inputMode="tel"
                maxLength={40}
                onBlur={() => checkOnBlur("phone", phone, validatePhone)}
                placeholder="e.g. 0803 123 4567"
                className={inputClass(errors.phone)}
              />
            </Field>
          </div>
        </FormStep>

        <FormStep number={2} title="Your CV *">
          {cv ? (
            <div className="flex items-center gap-4 rounded-2xl border border-[rgb(var(--careers-accent-rgb)/0.35)] bg-[rgb(var(--careers-accent-rgb)/0.05)] p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--careers-accent)] shadow-sm">
                <Icon name="file" className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy">{cv.name}</p>
                <p className="text-[12px] text-muted">
                  {formatBytes(cv.size)} · Ready to send
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCv(null)}
                aria-label="Remove CV"
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-white hover:text-danger"
              >
                <Icon name="close" />
              </button>
            </div>
          ) : (
            <label
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                pickCv(event.dataTransfer.files?.[0]);
              }}
              className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                dragging
                  ? "border-[var(--careers-accent)] bg-[rgb(var(--careers-accent-rgb)/0.06)]"
                  : errors.cv
                    ? "border-danger/50 bg-[#fff6f5]"
                    : "border-border bg-surface/40 hover:border-[rgb(var(--careers-accent-rgb)/0.5)] hover:bg-[rgb(var(--careers-accent-rgb)/0.03)]"
              }`}
            >
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={(event) => {
                  pickCv(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-[var(--careers-accent)] shadow-sm transition group-hover:-translate-y-0.5">
                <Icon name="upload" className="size-6" />
              </span>
              <span className="mt-4 text-[15px] font-semibold text-navy">
                <span className="text-[var(--careers-accent)]">Click to upload</span>{" "}
                or drag and drop
              </span>
              <span className="mt-1 text-[13px] text-muted">
                PDF or Word document, up to 5MB
              </span>
            </label>
          )}
          {errors.cv ? <p className="mt-2 text-[13px] text-danger">{errors.cv}</p> : null}
        </FormStep>

        <FormStep number={3} title="Cover letter" hint="Optional">
          <Field label="Why are you a great fit?" hideLabel>
            <textarea
              value={coverLetter}
              onChange={(event) => setCoverLetter(event.target.value)}
              rows={6}
              maxLength={COVER_LIMIT}
              placeholder={`Tell ${company.name} a little about yourself and why this role interests you.`}
              className={`${inputClass()} h-auto resize-y py-3 leading-relaxed`}
            />
          </Field>
          <p className="mt-1.5 text-right text-[12px] text-muted">
            {coverLetter.length}/{COVER_LIMIT}
          </p>
        </FormStep>

        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <input
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-border bg-surface/40 px-6 py-6 sm:px-8">
        <p className="text-[12px] leading-relaxed text-muted">
          By applying, you agree that {company.name} may store and review your
          details for this and similar roles. Your information is processed
          through WorkVale on their behalf.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--careers-accent)] px-7 text-[15px] font-semibold text-[var(--careers-on-accent)] transition hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Sending…
            </>
          ) : (
            <>
              Submit application
              <Icon name="arrow-right" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function ApplicationSent({
  company,
  vacancy,
  embedded = false,
}: {
  company: CareersCompany;
  vacancy: CareersVacancy;
  embedded?: boolean;
}) {
  return (
    <div
      className={
        embedded
          ? "relative animate-soft-scale bg-white px-5 py-8 text-center sm:px-8 sm:py-10"
          : "relative animate-soft-scale overflow-hidden rounded-3xl border border-border bg-white px-6 py-12 text-center shadow-[0_20px_50px_rgba(5,28,61,0.06)] sm:px-10"
      }
    >
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[var(--careers-accent)] text-[var(--careers-on-accent)]">
        <Icon name="check" className="size-8" strokeWidth={2.6} />
      </span>
      <h2 className="mt-6 font-display text-3xl font-bold text-navy">
        Application sent
      </h2>
      <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-slate">
        Thank you for applying for{" "}
        <span className="font-semibold text-navy">{vacancy.title}</span> at{" "}
        {company.name}. Good luck!
      </p>
    </div>
  );
}

function FormStep({
  number,
  title,
  hint,
  children,
}: {
  number: number;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-4 flex items-center gap-3">
        <span className="flex size-7 items-center justify-center rounded-full bg-navy text-[13px] font-bold text-white">
          {number}
        </span>
        <span className="text-[17px] font-semibold text-navy">{title}</span>
        {hint ? (
          <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">
            {hint}
          </span>
        ) : null}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  error,
  className,
  hideLabel = false,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  hideLabel?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span
        className={hideLabel ? "sr-only" : "mb-1.5 block text-[13px] font-semibold text-navy"}
      >
        {label}
      </span>
      {children}
      {error ? <span className="mt-1.5 block text-[13px] text-danger">{error}</span> : null}
    </label>
  );
}

function inputClass(error?: string) {
  return `h-12 w-full rounded-xl border bg-white px-4 text-[15px] text-navy transition outline-none placeholder:text-muted/80 focus:ring-4 ${
    error
      ? "border-danger/60 focus:border-danger focus:ring-danger/10"
      : "border-border hover:border-navy/20 focus:border-[var(--careers-accent)] focus:ring-[rgb(var(--careers-accent-rgb)/0.12)]"
  }`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
