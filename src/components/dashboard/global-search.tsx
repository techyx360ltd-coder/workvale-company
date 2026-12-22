"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  companyFooterLinks,
  companyNavSections,
} from "@/lib/company-nav";
import { globalSearch, type GlobalSearchHit } from "@/lib/api";
import {
  filterFooterLinks,
  filterNavSections,
} from "@/lib/module-access";

type PageHit = {
  id: string;
  type: "page";
  title: string;
  subtitle: string;
  href: string;
};

type SearchRow = GlobalSearchHit | PageHit;

function buildPageShortcuts(
  sections: typeof companyNavSections,
  footer: typeof companyFooterLinks,
): PageHit[] {
  return [
    ...sections.flatMap((section) => {
      if (section.href) {
        return [
          {
            id: `page-${section.id}`,
            type: "page" as const,
            title: section.label,
            subtitle: "Go to page",
            href: section.href,
          },
        ];
      }
      return section.items.map((item) => ({
        id: `page-${item.href}`,
        type: "page" as const,
        title: item.label,
        subtitle: section.label,
        href: item.href,
      }));
    }),
    ...footer.map((item) => ({
      id: `page-${item.href}`,
      type: "page" as const,
      title: item.label,
      subtitle: "Support",
      href: item.href,
    })),
  ];
}

function matchPages(q: string, pages: PageHit[]): PageHit[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  return pages
    .filter(
      (page) =>
        page.title.toLowerCase().includes(needle) ||
        page.subtitle.toLowerCase().includes(needle),
    )
    .slice(0, 6);
}

function typeLabel(type: SearchRow["type"]) {
  switch (type) {
    case "employee":
      return "Employee";
    case "client":
      return "Client";
    case "vacancy":
      return "Vacancy";
    case "page":
      return "Page";
  }
}

export function GlobalSearch() {
  const router = useRouter();
  const { session } = useCompanySession();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<GlobalSearchHit[]>([]);
  const [clients, setClients] = useState<GlobalSearchHit[]>([]);
  const [vacancies, setVacancies] = useState<GlobalSearchHit[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const entitlement = session?.entitlement ?? null;
  const permissions = session?.user.permissions ?? null;
  const pageShortcuts = useMemo(
    () =>
      buildPageShortcuts(
        filterNavSections({ entitlement, permissions }),
        filterFooterLinks({ entitlement, permissions }),
      ),
    [entitlement, permissions],
  );
  const pages = useMemo(
    () => matchPages(query, pageShortcuts),
    [query, pageShortcuts],
  );

  const rows = useMemo<SearchRow[]>(() => {
    return [...employees, ...clients, ...vacancies, ...pages];
  }, [employees, clients, vacancies, pages]);

  const grouped = useMemo(() => {
    return [
      { key: "employees", label: "Employees", items: employees },
      { key: "clients", label: "Clients", items: clients },
      { key: "vacancies", label: "Vacancies", items: vacancies },
      { key: "pages", label: "Pages", items: pages },
    ].filter((group) => group.items.length > 0);
  }, [employees, clients, vacancies, pages]);

  const close = useCallback(() => {
    setOpen(false);
    setMobileOpen(false);
    setActiveIndex(0);
  }, []);

  const goTo = useCallback(
    (href: string) => {
      close();
      setQuery("");
      router.push(href);
    },
    [close, router],
  );

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      const isMod = event.metaKey || event.ctrlKey;
      if (isMod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        close();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [close]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setEmployees([]);
      setClients([]);
      setVacancies([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void globalSearch(q)
        .then((result) => {
          if (cancelled) return;
          setEmployees(result.employees);
          setClients(result.clients);
          setVacancies(result.vacancies);
          setActiveIndex(0);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setEmployees([]);
          setClients([]);
          setVacancies([]);
          setError(
            err instanceof Error ? err.message : "Unable to search right now.",
          );
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      inputRef.current?.blur();
      return;
    }

    if (!open || rows.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % rows.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + rows.length) % rows.length);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const hit = rows[activeIndex];
      if (hit) goTo(hit.href);
    }
  }

  useEffect(() => {
    if (mobileOpen) {
      mobileInputRef.current?.focus();
    }
  }, [mobileOpen]);

  const showPanel = open && query.trim().length >= 1;
  const showApiEmpty =
    query.trim().length >= 2 &&
    !loading &&
    !error &&
    employees.length === 0 &&
    clients.length === 0 &&
    vacancies.length === 0 &&
    pages.length === 0;

  let flatIndex = -1;

  const resultsContent = (
    <>
      {query.trim().length < 2 ? (
        <p className="px-4 py-3 text-sm text-muted">
          Type at least 2 characters to search people, clients, and pages.
        </p>
      ) : null}

      {loading ? (
        <p className="px-4 py-3 text-sm text-muted">Searching…</p>
      ) : null}

      {error ? (
        <p className="px-4 py-3 text-sm text-danger">{error}</p>
      ) : null}

      {showApiEmpty ? (
        <p className="px-4 py-3 text-sm text-muted">
          No matches for “{query.trim()}”.
        </p>
      ) : null}

      <div className="max-h-80 overflow-y-auto py-1">
        {grouped.map((group) => (
          <div key={group.key} className="py-1">
            <p className="px-4 py-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
              {group.label}
            </p>
            <ul>
              {group.items.map((item) => {
                flatIndex += 1;
                const index = flatIndex;
                const active = index === activeIndex;
                return (
                  <li
                    key={`${item.type}-${item.id}`}
                    role="option"
                    aria-selected={active}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => goTo(item.href)}
                      className={`flex w-full items-start gap-3 px-4 py-2.5 text-left transition ${
                        active ? "bg-primary-soft" : "hover:bg-surface"
                      }`}
                    >
                      <span
                        className={`mt-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          active
                            ? "bg-white text-primary"
                            : "bg-surface text-muted"
                        }`}
                      >
                        {typeLabel(item.type)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-navy">
                          {item.title}
                        </span>
                        {item.subtitle ? (
                          <span className="block truncate text-xs text-muted">
                            {item.subtitle}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <div ref={rootRef} className="relative sm:w-full sm:min-w-[220px] sm:max-w-md sm:flex-1">
      <button
        type="button"
        onClick={() => {
          setMobileOpen(true);
          setOpen(true);
        }}
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-navy transition hover:bg-surface sm:hidden"
        aria-label="Search"
      >
        <SearchIcon className="h-4 w-4" />
      </button>

      <label className="relative hidden sm:block">
        <span className="sr-only">Global search</span>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onInputKeyDown}
          placeholder="Search employees, clients, payroll…"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          className="h-10 w-full rounded-xl border border-border bg-surface pr-14 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-muted">
          ⌘ K
        </span>
      </label>

      {showPanel ? (
        <div
          id={listId}
          role="listbox"
          className="absolute top-[calc(100%+8px)] right-0 left-0 z-50 hidden overflow-hidden rounded-2xl border border-border bg-white shadow-[0_16px_40px_rgba(5,28,61,0.14)] sm:block"
        >
          {resultsContent}
        </div>
      ) : null}

      {mobileOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Search"
              className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:hidden"
            >
              <button
                type="button"
                className="absolute inset-0 bg-navy/40 animate-fade-in"
                aria-label="Close search"
                onClick={close}
              />
              <div className="relative flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
                <div className="flex items-center gap-2 border-b border-border p-3">
                  <div className="relative flex-1">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      ref={mobileInputRef}
                      type="search"
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(true);
                      }}
                      onKeyDown={onInputKeyDown}
                      placeholder="Search employees, clients, payroll…"
                      aria-label="Global search"
                      className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={close}
                    aria-label="Close search"
                    title="Close"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-muted transition hover:bg-border/60 hover:text-navy"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                </div>
                <div role="listbox" className="min-h-0 flex-1 overflow-y-auto">
                  {resultsContent}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
