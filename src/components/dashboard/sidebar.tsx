"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  BriefcaseIcon,
  BuildingIcon,
  GridIcon,
  MessageIcon,
  OpsIcon,
  SettingsIcon,
  ShieldIcon,
  SupportIcon,
  WalletIcon,
} from "@/components/dashboard/nav-icons";
import {
  findSectionIdForPath,
  isNavPathActive,
} from "@/lib/company-nav";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  organisationLabel,
  workspaceLabel,
} from "@/lib/company-session";
import {
  filterFooterLinks,
  filterNavSections,
} from "@/lib/module-access";

const sectionIcons = {
  overview: GridIcon,
  "business-management": BuildingIcon,
  "workforce-operations": OpsIcon,
  recruitment: BriefcaseIcon,
  "payroll-finance": WalletIcon,
  communication: MessageIcon,
  administration: ShieldIcon,
} as const;

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
      aria-hidden
    >
      <path
        d="M5 7.5 10 12.5 15 7.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type SidebarProps = {
  onNavigate?: () => void;
};

export function Sidebar({ onNavigate }: SidebarProps) {
  const { session } = useCompanySession();
  const pathname = usePathname();
  const entitlement = session?.entitlement ?? null;
  const permissions = session?.user.permissions ?? null;
  const navSections = useMemo(
    () => filterNavSections({ entitlement, permissions }),
    [entitlement, permissions],
  );
  const footerLinks = useMemo(
    () => filterFooterLinks({ entitlement, permissions }),
    [entitlement, permissions],
  );
  const [openSectionId, setOpenSectionId] = useState(() =>
    findSectionIdForPath(pathname),
  );

  useEffect(() => {
    setOpenSectionId(findSectionIdForPath(pathname));
  }, [pathname]);

  function toggleSection(sectionId: string) {
    setOpenSectionId((current) => (current === sectionId ? "" : sectionId));
  }

  return (
    <aside className="flex h-full w-[260px] shrink-0 flex-col overflow-hidden border-r border-border bg-white">
      <div className="shrink-0 px-5 pt-6 pb-4">
        <Link href="/dashboard" onClick={onNavigate} className="mb-4 block">
          <Image
            src="/workvale-logo.png"
            alt="WorkVale"
            width={180}
            height={48}
            className="h-10 w-auto"
            priority
          />
        </Link>
        <div className="hidden rounded-xl border border-border bg-surface px-3 py-2.5 sm:block">
          {session?.organisation?.logoUrl ? (
            <div className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={session.organisation.logoUrl}
                alt={organisationLabel(session.organisation)}
                className="max-h-9 max-w-full object-contain"
              />
            </div>
          ) : (
            <>
              <p className="truncate text-xs font-semibold text-navy">
                {organisationLabel(session?.organisation ?? null)}
              </p>
              <p className="truncate text-[11px] text-muted">
                {workspaceLabel(session?.organisation ?? null)}
              </p>
            </>
          )}
        </div>
        <div className="mt-4 h-px w-full bg-border" />
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-2">
        {navSections.map((section) => {
          const open = openSectionId === section.id;
          const isLeafLink = Boolean(section.href) && section.items.length === 0;
          const sectionHasActive = isLeafLink
            ? Boolean(section.href && isNavPathActive(pathname, section.href))
            : section.items.some((item) =>
                isNavPathActive(pathname, item.href),
              );
          const Icon =
            sectionIcons[section.id as keyof typeof sectionIcons] ?? SettingsIcon;
          const rowClass = `flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition hover:bg-surface ${
            sectionHasActive
              ? "bg-primary-soft text-primary"
              : "text-navy hover:text-navy"
          }`;

          if (isLeafLink && section.href) {
            return (
              <Link
                key={section.id}
                href={section.href}
                onClick={onNavigate}
                className={rowClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{section.label}</span>
              </Link>
            );
          }

          return (
            <div key={section.id} className="rounded-xl">
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                aria-expanded={open}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition hover:bg-surface ${
                  sectionHasActive ? "text-primary" : "text-navy"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate text-[13px] font-semibold">
                    {section.label}
                  </span>
                </span>
                <ChevronIcon open={open} />
              </button>

              {open ? (
                <ul className="mt-1 mb-2 ml-3 space-y-0.5 border-l border-border pl-2">
                  {section.items.map((item) => {
                    const active = isNavPathActive(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          className={`block rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                            active
                              ? "bg-primary-soft text-primary"
                              : "text-navy/70 hover:bg-surface hover:text-navy"
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-1 border-t border-border px-3 py-4">
        {footerLinks.map((item) => {
          const active = isNavPathActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                active
                  ? "bg-primary-soft text-primary"
                  : "text-navy/75 hover:bg-surface hover:text-navy"
              }`}
            >
              <SupportIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
