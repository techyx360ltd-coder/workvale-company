"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  formatCareersSalary,
  getCareersCompany,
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
  daysFromToday,
  postedLabel,
  useCareersBasePath,
  websiteHref,
  websiteLabel,
} from "./careers-shell";

export function CareersCompanyPage() {
  const { companySlug } = useParams<{ companySlug: string }>();
  const base = useCareersBasePath();
  const [company, setCompany] = useState<CareersCompany | null>(null);
  const [vacancies, setVacancies] = useState<CareersVacancy[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");

  useEffect(() => {
    let cancelled = false;
    getCareersCompany(companySlug)
      .then((data) => {
        if (cancelled) return;
        setCompany(data.company);
        setVacancies(data.vacancies);
        document.title = `Careers at ${data.company.name}`;
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "This careers page is not available.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companySlug]);

  const departments = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of vacancies) {
      if (row.department) counts.set(row.department, (counts.get(row.department) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [vacancies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vacancies.filter((row) => {
      if (department !== "all" && row.department !== department) return false;
      if (!q) return true;
      return [row.title, row.department, row.workLocation, row.reference]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [vacancies, search, department]);

  if (loading) {
    return (
      <CareersShell>
        <CareersSkeleton />
      </CareersShell>
    );
  }

  if (error || !company) {
    return (
      <CareersShell>
        <CareersMessage
          title="Careers page not found"
          body={error ?? "This careers page is not available."}
          icon="search"
        />
      </CareersShell>
    );
  }

  const hiring = vacancies.length > 0;

  async function shareCompany() {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) {
        await navigator.share({ title: `Careers at ${company?.name}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied", "Share it with someone who would love to work here.");
    } catch {
      // Share sheet dismissed.
    }
  }

  return (
    <CareersShell company={company}>
      <section className="relative overflow-hidden border-b border-border/70">
        <HeroBackdrop />
        <Container className="relative py-8 sm:py-10 lg:py-12">
          <div className="max-w-3xl animate-fade-up">
            <div>
              <Badge>
                <span className="relative flex size-2">
                  {hiring ? (
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--careers-accent)] opacity-60" />
                  ) : null}
                  <span className="relative inline-flex size-2 rounded-full bg-[var(--careers-accent)]" />
                </span>
                {hiring ? "We are hiring" : "Careers"}
              </Badge>
            </div>
            <h1 className="mt-4 font-display text-3xl leading-[1.1] font-bold tracking-tight text-navy sm:text-4xl lg:text-5xl">
              Build your career at{" "}
              <span className="text-[var(--careers-accent)]">{company.name}</span>
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate sm:mt-5 sm:text-lg">
              Explore our open roles below and apply in a few minutes. No
              account needed.
            </p>

            <div className="mt-7 flex items-center gap-2.5 sm:mt-8 sm:gap-3">
              <a
                href="#roles"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--careers-accent)] px-4 text-sm font-semibold whitespace-nowrap text-[var(--careers-on-accent)] transition hover:opacity-90 sm:h-12 sm:px-6 sm:text-[15px]"
              >
                {hiring ? "View open roles" : "See careers"}
                <Icon name="arrow-right" />
              </a>
              {company.website ? (
                <a
                  href={websiteHref(company.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 min-w-0 items-center gap-2 rounded-full border border-border bg-white/80 px-4 text-sm font-semibold text-navy backdrop-blur transition hover:border-navy/20 hover:bg-white sm:h-12 sm:px-6 sm:text-[15px]"
                >
                  <span className="truncate">{websiteLabel(company.website)}</span>
                  <Icon name="external" className="size-4 shrink-0 text-muted" />
                </a>
              ) : null}
            </div>
          </div>

        </Container>
      </section>

      <Container id="roles" className="scroll-mt-20 py-14 sm:py-20">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.14em] text-[var(--careers-accent)] uppercase">
              Open positions
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy sm:text-4xl">
              Find your next role
            </h2>
          </div>
          {hiring ? (
            <label className="relative block w-full lg:w-80">
              <Icon
                name="search"
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title or location"
                aria-label="Search roles"
                className="h-12 w-full rounded-full border border-border bg-white pr-4 pl-11 text-sm text-navy transition outline-none placeholder:text-muted focus:border-[var(--careers-accent)] focus:ring-4 focus:ring-[rgb(var(--careers-accent-rgb)/0.12)]"
              />
            </label>
          ) : null}
        </div>

        {departments.length > 1 ? (
          <div className="-mx-5 mt-7 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Chip
              active={department === "all"}
              onClick={() => setDepartment("all")}
              label="All teams"
              count={vacancies.length}
            />
            {departments.map(([name, count]) => (
              <Chip
                key={name}
                active={department === name}
                onClick={() => setDepartment(name)}
                label={name}
                count={count}
              />
            ))}
          </div>
        ) : null}

        {!hiring ? (
          <div className="mt-10 rounded-3xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white text-[var(--careers-accent)] shadow-sm">
              <Icon name="briefcase" className="size-6" />
            </span>
            <p className="mt-5 text-lg font-semibold text-navy">No open roles right now</p>
            <p className="mx-auto mt-1.5 max-w-sm text-[15px] text-slate">
              {company.name} is not hiring at the moment. New roles appear here
              first, so check back soon.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
            <p className="font-semibold text-navy">No roles match your search</p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDepartment("all");
              }}
              className="mt-3 text-sm font-semibold text-[var(--careers-accent)] hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <p className="mt-8 text-sm text-muted">
              Showing {filtered.length} of {vacancies.length}{" "}
              {vacancies.length === 1 ? "role" : "roles"}
            </p>
            <ul className="mt-4 space-y-3">
              {filtered.map((row, index) => (
                <li
                  key={row.id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
                >
                  <RoleCard href={`${base}/${company.slug}/${row.id}`} vacancy={row} />
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="relative mt-16 overflow-hidden rounded-3xl bg-navy px-6 py-10 sm:px-10 sm:py-12">
          <div
            aria-hidden
            className="absolute -top-24 -right-16 size-72 rounded-full bg-[rgb(var(--careers-accent-rgb)/0.35)] blur-3xl"
          />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Know someone who would be a great fit?
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/70">
                Share this page with friends and colleagues. Great teams are
                often built through referrals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void shareCompany()}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-navy transition hover:-translate-y-0.5"
            >
              <Icon name="share" />
              Share careers page
            </button>
          </div>
        </div>
      </Container>
    </CareersShell>
  );
}

function RoleCard({ href, vacancy }: { href: string; vacancy: CareersVacancy }) {
  const salary = formatCareersSalary(vacancy.salaryMin, vacancy.salaryMax);
  const posted = postedLabel(vacancy.postedAt);
  const closesIn = daysFromToday(vacancy.closeAt);
  const closingSoon = closesIn != null && closesIn >= 0 && closesIn <= 7;
  return (
    <Link
      href={href}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-white p-5 transition duration-200 outline-none hover:-translate-y-0.5 hover:border-[rgb(var(--careers-accent-rgb)/0.45)] hover:shadow-[0_18px_40px_rgba(5,28,61,0.08)] focus-visible:ring-4 focus-visible:ring-[rgb(var(--careers-accent-rgb)/0.2)] sm:flex-row sm:items-center sm:gap-6 sm:p-6"
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-[var(--careers-accent)] transition-transform duration-300 group-hover:scale-y-100"
      />
      <div className="min-w-0 flex-1">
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
        <h3 className="mt-3 text-lg font-semibold tracking-tight text-navy transition group-hover:text-[var(--careers-accent)] sm:text-xl">
          {vacancy.title}
        </h3>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5">
          <MetaItem icon="pin">{vacancy.workLocation}</MetaItem>
          {salary ? <MetaItem icon="cash">{salary}</MetaItem> : null}
          {posted ? <MetaItem icon="clock">{posted}</MetaItem> : null}
        </div>
      </div>
      <span className="inline-flex items-center gap-2 self-start text-sm font-semibold text-navy sm:self-center">
        <span className="sm:hidden">View role</span>
        <span className="flex size-11 items-center justify-center rounded-full border border-border transition duration-200 group-hover:border-transparent group-hover:bg-[var(--careers-accent)] group-hover:text-[var(--careers-on-accent)]">
          <Icon name="arrow-right" className="size-[18px] transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </span>
    </Link>
  );
}

function Chip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition ${
        active
          ? "bg-navy text-white shadow-[0_8px_20px_rgba(5,28,61,0.18)]"
          : "border border-border bg-white text-slate hover:border-navy/20 hover:text-navy"
      }`}
    >
      {label}
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] ${
          active ? "bg-white/15 text-white" : "bg-surface text-muted"
        }`}
      >
        {count}
      </span>
    </button>
  );
}