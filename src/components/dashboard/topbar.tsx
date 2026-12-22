"use client";

import Link from "next/link";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { GlobalSearch } from "@/components/dashboard/global-search";
import { MessagesChatLink } from "@/components/dashboard/messages-chat-link";
import { NotificationBell } from "@/components/dashboard/notification-bell";
import { ProfileMenu } from "@/components/dashboard/profile-menu";
import { MenuIcon } from "@/components/dashboard/nav-icons";
import { findHrefForBreadcrumbLabel } from "@/lib/company-nav";
import { organisationLabel } from "@/lib/company-session";

type TopbarProps = {
  breadcrumb: string;
  onOpenSidebar?: () => void;
};

export function Topbar({ breadcrumb, onOpenSidebar }: TopbarProps) {
  const { session } = useCompanySession();
  const parts = breadcrumb.split(" / ").map((part) => part.trim());

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {onOpenSidebar ? (
            <button
              type="button"
              onClick={onOpenSidebar}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-navy transition hover:bg-surface lg:hidden"
              aria-label="Open navigation"
            >
              <MenuIcon className="h-4 w-4" />
            </button>
          ) : null}
          <Link
            href="/dashboard"
            className="flex min-w-0 items-center sm:hidden"
            aria-label={organisationLabel(session?.organisation ?? null)}
          >
            {session?.organisation?.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={session.organisation.logoUrl}
                alt={organisationLabel(session.organisation)}
                className="max-h-8 max-w-[120px] object-contain"
              />
            ) : (
              <span className="truncate text-sm font-semibold text-navy">
                {organisationLabel(session?.organisation ?? null)}
              </span>
            )}
          </Link>
          <nav
            aria-label="Breadcrumb"
            className="hidden min-w-0 text-sm font-medium text-muted sm:block"
          >
            <ol className="flex min-w-0 flex-wrap items-center">
              {parts.map((part, index) => {
                const isLast = index === parts.length - 1;
                const href = isLast ? null : findHrefForBreadcrumbLabel(part);

                return (
                  <li key={`${part}-${index}`} className="inline-flex items-center">
                    {index > 0 ? (
                      <span className="mx-1.5 text-border" aria-hidden>
                        /
                      </span>
                    ) : null}
                    {isLast ? (
                      <span
                        className="font-semibold text-navy"
                        aria-current="page"
                      >
                        {part}
                      </span>
                    ) : href ? (
                      <Link
                        href={href}
                        className="text-primary transition hover:text-primary-hover hover:underline"
                      >
                        {part}
                      </Link>
                    ) : (
                      <span>{part}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
          <div className="sm:min-w-[220px] sm:max-w-md sm:flex-1 lg:max-w-sm">
            <GlobalSearch />
          </div>

          <MessagesChatLink />

          <NotificationBell />

          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
