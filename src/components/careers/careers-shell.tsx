"use client";

import Link from "next/link";
import {
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { CareersCompany } from "@/lib/api/careers";

const DEFAULT_ACCENT = "#08bb1e";

function subscribeNoop() {
  return () => {};
}

/**
 * Path prefix for careers links: "" on careers.workvalehq.com (the proxy
 * rewrites `/{slug}`), "/careers" when served from the company app host.
 */
export function useCareersBasePath() {
  return useSyncExternalStore(
    subscribeNoop,
    () =>
      window.location.pathname === "/careers" ||
      window.location.pathname.startsWith("/careers/")
        ? "/careers"
        : "",
    () => "/careers",
  );
}

function parseHex(colour: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim());
  if (!match) return null;
  const hex =
    match[1].length === 3
      ? match[1]
          .split("")
          .map((c) => c + c)
          .join("")
      : match[1];
  const value = Number.parseInt(hex, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** CSS variables for the company's brand colour, with readable text on top of it. */
function careersTheme(company: CareersCompany | null | undefined): CSSProperties {
  const colour = company?.primaryColour?.trim() ?? "";
  const rgb = parseHex(colour) ?? parseHex(DEFAULT_ACCENT)!;
  const accent = parseHex(colour) ? colour : DEFAULT_ACCENT;
  const luminance = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  return {
    "--careers-accent": accent,
    "--careers-accent-rgb": rgb.join(" "),
    "--careers-on-accent": luminance > 0.65 ? "#051c3d" : "#ffffff",
  } as CSSProperties;
}

export function Container({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div id={id} className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>
      {children}
    </div>
  );
}

export function CareersShell({
  company,
  children,
}: {
  company?: CareersCompany | null;
  children: ReactNode;
}) {
  const base = useCareersBasePath();
  return (
    <div
      className="flex min-h-dvh flex-col bg-white selection:bg-[rgb(var(--careers-accent-rgb)/0.2)]"
      style={careersTheme(company)}
    >
      <header className="sticky top-0 z-30 border-b border-border/70 bg-white/85 backdrop-blur-md">
        <Container className="flex h-16 items-center justify-between gap-4">
          {company ? (
            <Link
              href={`${base}/${company.slug}`}
              className="flex min-w-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[var(--careers-accent)]"
            >
              {company.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- company logo on external storage
                <img
                  src={company.logoUrl}
                  alt={company.name}
                  className="h-9 w-auto max-w-[180px] object-contain"
                />
              ) : (
                <span className="truncate text-[16px] font-bold text-navy">
                  {company.name}
                </span>
              )}
            </Link>
          ) : (
            <span className="text-[15px] font-semibold text-navy">Careers</span>
          )}
          {company ? (
            <nav className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Link
                href={`${base}/${company.slug}#roles`}
                className="rounded-full px-3 py-2 text-[13px] font-semibold text-slate transition hover:bg-surface hover:text-navy"
              >
                Open roles
              </Link>
              {company.website ? (
                <a
                  href={websiteHref(company.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold text-slate transition hover:bg-surface hover:text-navy sm:inline-flex"
                >
                  Website
                  <Icon name="external" className="size-3.5" />
                </a>
              ) : null}
            </nav>
          ) : null}
        </Container>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-surface/60">
        <Container className="flex flex-col items-center justify-between gap-3 py-8 text-[13px] text-muted sm:flex-row">
          <span>{company ? `Careers at ${company.name}` : "Careers"}</span>
          <a
            href="https://workvalehq.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 transition hover:text-navy"
          >
            <span>Hiring powered by</span>
            {/* eslint-disable-next-line @next/next/no-img-element -- small static brand mark */}
            <img src="/workvale-logo.png" alt="WorkVale" className="h-5 w-auto" />
          </a>
        </Container>
      </footer>
    </div>
  );
}

/** Uniform, very light brand-tinted surface behind page heroes. */
export function HeroBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 bg-[rgb(var(--careers-accent-rgb)/0.06)]"
    />
  );
}

export function CompanyMark({
  company,
  size = "md",
}: {
  company: CareersCompany;
  size?: "sm" | "md" | "lg";
}) {
  const box =
    size === "sm"
      ? "size-9 rounded-xl text-sm"
      : size === "lg"
        ? "size-20 rounded-2xl text-2xl sm:size-24"
        : "size-12 rounded-xl text-base";
  if (company.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- company logo on external storage
      <img
        src={company.logoUrl}
        alt={`${company.name} logo`}
        className={`${box} shrink-0 border border-border bg-white object-contain p-1.5 ${
          size === "lg" ? "shadow-[0_12px_32px_rgba(5,28,61,0.12)]" : ""
        }`}
      />
    );
  }
  const initials = company.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className={`${box} flex shrink-0 items-center justify-center bg-[var(--careers-accent)] font-bold text-[var(--careers-on-accent)] ${
        size === "lg" ? "shadow-[0_12px_32px_rgba(5,28,61,0.12)]" : ""
      }`}
      aria-hidden
    >
      {initials || "C"}
    </span>
  );
}

export function CareersMessage({
  title,
  body,
  action,
  icon = "briefcase",
}: {
  title: string;
  body: string;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <section className="relative overflow-hidden">
      <HeroBackdrop />
      <Container className="relative flex min-h-[60vh] items-center justify-center py-16">
        <div className="w-full max-w-md animate-fade-up rounded-3xl border border-border bg-white/90 px-8 py-12 text-center shadow-[0_24px_60px_rgba(5,28,61,0.08)] backdrop-blur">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[rgb(var(--careers-accent-rgb)/0.1)] text-[var(--careers-accent)]">
            <Icon name={icon} className="size-6" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-bold text-navy">{title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-slate">{body}</p>
          {action ? <div className="mt-7">{action}</div> : null}
        </div>
      </Container>
    </section>
  );
}

export function CareersSkeleton() {
  return (
    <div aria-busy className="animate-pulse">
      <div className="border-b border-border bg-surface/40">
        <Container className="space-y-5 py-16">
          <div className="size-20 rounded-2xl bg-input" />
          <div className="h-10 w-2/3 max-w-xl rounded-xl bg-input" />
          <div className="h-5 w-1/2 max-w-md rounded-lg bg-input" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-36 rounded-full bg-input" />
            <div className="h-11 w-28 rounded-full bg-input" />
          </div>
        </Container>
      </div>
      <Container className="space-y-4 py-12">
        {[0, 1, 2].map((key) => (
          <div key={key} className="h-28 rounded-2xl bg-input/70" />
        ))}
      </Container>
    </div>
  );
}

export function MetaItem({
  icon,
  children,
}: {
  icon: IconName;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13.5px] text-slate">
      <Icon name={icon} className="size-4 text-muted" />
      {children}
    </span>
  );
}

export function Badge({
  children,
  tone = "accent",
}: {
  children: ReactNode;
  tone?: "accent" | "neutral" | "warning";
}) {
  const toneClass =
    tone === "accent"
      ? "bg-[rgb(var(--careers-accent-rgb)/0.1)] text-[var(--careers-accent)] ring-[rgb(var(--careers-accent-rgb)/0.2)]"
      : tone === "warning"
        ? "bg-[#fff5e6] text-[#b45f00] ring-[#ffd8a8]"
        : "bg-surface text-slate ring-border";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ring-inset ${toneClass}`}
    >
      {children}
    </span>
  );
}

export type IconName =
  | "pin"
  | "briefcase"
  | "cash"
  | "calendar"
  | "users"
  | "clock"
  | "arrow-right"
  | "arrow-left"
  | "share"
  | "external"
  | "search"
  | "file"
  | "upload"
  | "check"
  | "close"
  | "mail"
  | "sparkle";

const ICON_PATHS: Record<IconName, string> = {
  pin: "M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  briefcase:
    "M9 6V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1M4 6h16a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1Zm-1 6h18",
  cash: "M3 7h18v10H3V7Zm9 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 10v4m12-4v4",
  calendar:
    "M7 3v3m10-3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  users:
    "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1m17 0v-1a4 4 0 0 0-3-3.9M13 4.1a4 4 0 0 1 0 7.8M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2",
  "arrow-right": "M5 12h14m-6-6 6 6-6 6",
  "arrow-left": "M19 12H5m6 6-6-6 6-6",
  share:
    "M8.6 13.5l6.8 4M15.4 6.5l-6.8 4M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  external: "M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  search: "m20 20-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z",
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5M9 13h6m-6 4h4",
  upload: "M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3",
  check: "m5 12.5 4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6 6 18",
  mail: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm0 1 8 6 8-6",
  sparkle:
    "M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8L12 3Zm6.5 11 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z",
};

export function Icon({
  name,
  className = "size-4",
  strokeWidth = 1.8,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

/** "Posted today", "Posted 3 days ago", or the date for older roles. */
export function postedLabel(value: string | null) {
  const days = daysFromToday(value);
  if (days == null) return null;
  const ago = -days;
  if (ago <= 0) return "Posted today";
  if (ago === 1) return "Posted yesterday";
  if (ago < 7) return `Posted ${ago} days ago`;
  if (ago < 30) {
    const weeks = Math.floor(ago / 7);
    return `Posted ${weeks} week${weeks === 1 ? "" : "s"} ago`;
  }
  return null;
}

/** Days until a "YYYY-MM-DD" date (negative when in the past). */
export function daysFromToday(value: string | null) {
  if (!value) return null;
  const target = Date.parse(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(target)) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / 86_400_000);
}

export function websiteHref(website: string) {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

export function websiteLabel(website: string) {
  return website.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}
