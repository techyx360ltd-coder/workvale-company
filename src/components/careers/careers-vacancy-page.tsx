"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  formatCareersDate,
  formatCareersSalary,
  getCareersVacancy,
  type CareersCompany,
  type CareersVacancy,
} from "@/lib/api/careers";
import { toast } from "@/lib/toast";
import { CareersApplyModal } from "./careers-apply-page";
import {
  Badge,
  CareersMessage,
  CareersShell,
  CareersSkeleton,
  CompanyMark,
  Container,
  HeroBackdrop,
  Icon,
  MetaItem,
  daysFromToday,
  postedLabel,
  useCareersBasePath,
  type IconName,
} from "./careers-shell";

export function CareersVacancyPage() {
  const { companySlug, vacancyId } = useParams<{
    companySlug: string;
    vacancyId: string;
  }>();
  const base = useCareersBasePath();
  const [company, setCompany] = useState<CareersCompany | null>(null);
  const [vacancy, setVacancy] = useState<CareersVacancy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCareersVacancy(companySlug, vacancyId)
      .then((data) => {
        if (cancelled) return;
        setCompany(data.company);
        setVacancy(data.vacancy);
        document.title = `${data.vacancy.title} at ${data.company.name}`;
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
  const closes = formatCareersDate(vacancy.closeAt);
  const posted =
    postedLabel(vacancy.postedAt) ??
    (formatCareersDate(vacancy.postedAt)
      ? `Posted ${formatCareersDate(vacancy.postedAt)}`
      : null);
  const closesIn = daysFromToday(vacancy.closeAt);
  const closingSoon = closesIn != null && closesIn >= 0 && closesIn <= 7;

  async function share() {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) {
        await navigator.share({ title: `${vacancy?.title} at ${company?.name}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied", "Share it with someone who would be a great fit.");
    } catch {
      // Share sheet dismissed.
    }
  }

  return (
    <CareersShell company={company}>
      <section className="relative overflow-hidden border-b border-border/70">
        <HeroBackdrop />
        <Container className="relative py-10 sm:py-14 lg:py-16">
          <Link
            href={`${base}/${company.slug}`}
            className="group inline-flex items-center gap-2 text-[13px] font-semibold text-slate transition hover:text-navy"
          >
            <Icon
              name="arrow-left"
              className="size-4 transition-transform group-hover:-translate-x-0.5"
            />
            All roles at {company.name}
          </Link>

          <div className="mt-6 max-w-3xl animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{vacancy.department}</Badge>
              {closingSoon ? (
                <Badge tone="warning">
                  {closesIn === 0
                    ? "Closes today"
                    : `Closes in ${closesIn} day${closesIn === 1 ? "" : "s"}`}
                </Badge>
              ) : null}
              {vacancy.openings > 1 ? (
                <Badge tone="neutral">{vacancy.openings} openings</Badge>
              ) : null}
            </div>
            <h1 className="mt-4 font-display text-3xl leading-[1.12] font-bold tracking-tight text-navy sm:text-5xl">
              {vacancy.title}
            </h1>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 sm:mt-5 sm:gap-x-6">
              <MetaItem icon="briefcase">{company.name}</MetaItem>
              <MetaItem icon="pin">{vacancy.workLocation}</MetaItem>
              {salary ? <MetaItem icon="cash">{salary}</MetaItem> : null}
              {posted ? <MetaItem icon="clock">{posted}</MetaItem> : null}
            </div>
            <div className="mt-7 flex items-center gap-2.5 sm:mt-8 sm:gap-3">
              <button
                type="button"
                onClick={() => setApplyOpen(true)}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--careers-accent)] px-4 text-sm font-semibold whitespace-nowrap text-[var(--careers-on-accent)] transition hover:opacity-90 sm:h-12 sm:px-6 sm:text-[15px]"
              >
                Apply for this role
                <Icon name="arrow-right" />
              </button>
              <button
                type="button"
                onClick={() => void share()}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-white/80 px-4 text-sm font-semibold whitespace-nowrap text-navy backdrop-blur transition hover:border-navy/20 hover:bg-white sm:h-12 sm:px-6 sm:text-[15px]"
              >
                <Icon name="share" />
                Share
              </button>
            </div>
          </div>
        </Container>
      </section>

      <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <div className="min-w-0">
          {vacancy.summary ? (
            <ContentSection title="About the role">
              <RichText text={vacancy.summary} />
            </ContentSection>
          ) : null}
          {vacancy.requirements ? (
            <ContentSection title="What we are looking for">
              <RichText text={vacancy.requirements} />
            </ContentSection>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.07)]">
            <div className="flex items-center gap-3 border-b border-border bg-surface/50 px-6 py-5">
              <CompanyMark company={company} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-navy">{company.name}</p>
              </div>
            </div>
            <dl className="space-y-4 px-6 py-5">
              <Fact icon="pin" label="Location" value={vacancy.workLocation} />
              <Fact icon="briefcase" label="Team" value={vacancy.department} />
              {salary ? <Fact icon="cash" label="Salary" value={salary} /> : null}
              <Fact
                icon="calendar"
                label="Closing date"
                value={closes ?? "Open until filled"}
              />
              <Fact icon="file" label="Reference" value={vacancy.reference} />
            </dl>
            <div className="px-6 pb-6">
              <button
                type="button"
                onClick={() => setApplyOpen(true)}
                className="flex h-12 w-full items-center justify-center rounded-full bg-[var(--careers-accent)] text-[15px] font-semibold text-[var(--careers-on-accent)] transition hover:opacity-90"
              >
                Apply now
              </button>
              <p className="mt-3 text-center text-[12px] text-muted">
                Takes about 2 minutes. No account needed.
              </p>
            </div>
          </div>
        </aside>
      </Container>

      <CareersApplyModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        company={company}
        vacancy={vacancy}
      />
    </CareersShell>
  );
}

function ContentSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10 sm:mb-12">
      <h2 className="flex items-center gap-3 font-display text-xl font-bold text-navy sm:text-2xl">
        <span aria-hidden className="h-5 w-1 rounded-full bg-[var(--careers-accent)] sm:h-6" />
        {title}
      </h2>
      <div className="mt-4 sm:mt-5">{children}</div>
    </section>
  );
}

/** Plain text with blank-line paragraphs and "-", "*" or "•" bullet lines. */
function RichText({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <div className="space-y-3.5 text-[14px] leading-[1.7] text-slate sm:space-y-4 sm:text-[16px] sm:leading-[1.75]">
      {blocks.map((block, index) => {
        const lines = block
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        const bullets = lines.length > 0 && lines.every((line) => /^[-*•]\s+/.test(line));
        if (bullets) {
          return (
            <ul key={index} className="space-y-3">
              {lines.map((line, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-[5px] flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--careers-accent-rgb)/0.12)] text-[var(--careers-accent)]">
                    <Icon name="check" className="size-3" strokeWidth={3} />
                  </span>
                  <span>{line.replace(/^[-*•]\s+/, "")}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="whitespace-pre-line">
            {lines.join("\n")}
          </p>
        );
      })}
    </div>
  );
}

function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-slate">
        <Icon name={icon} className="size-[18px]" />
      </span>
      <div className="min-w-0">
        <dt className="text-[12px] text-muted">{label}</dt>
        <dd className="text-sm font-semibold break-words text-navy">{value}</dd>
      </div>
    </div>
  );
}
