"use client";

import Link from "next/link";
import { GlobalSearch } from "@/components/dashboard/global-search";
import { MessagesChatLink } from "@/components/dashboard/messages-chat-link";
import { NotificationBell } from "@/components/dashboard/notification-bell";
import { ProfileMenu } from "@/components/dashboard/profile-menu";
import { MenuIcon } from "@/components/dashboard/nav-icons";
import { findHrefForBreadcrumbLabel } from "@/lib/company-nav";

type TopbarProps = {
  breadcrumb: string;
  onOpenSidebar?: () => void;
};

export function Topbar({ breadcrumb, onOpenSidebar }: TopbarProps) {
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
          <nav
            aria-label="Breadcrumb"
            className="min-w-0 text-sm font-medium text-muted"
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

        <div className="flex flex-1 items-center justify-end gap-3">
          <div className="order-last w-full min-w-[220px] max-w-md flex-1 basis-full sm:order-none sm:basis-auto lg:max-w-sm">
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
