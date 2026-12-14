"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export type CustomSelectOption = {
  value: string;
  label: string;
};

type Placement = "auto" | "top" | "bottom";

type CustomSelectProps = {
  label?: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  /** Prefer opening direction. `auto` flips based on available viewport space. */
  placement?: Placement;
  /** Show a search field in the menu (useful for long lists like countries). */
  searchable?: boolean;
  searchPlaceholder?: string;
};

type MenuCoords = {
  top: number;
  left: number;
  width: number;
  placement: "top" | "bottom";
};

export function CustomSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Select…",
  className = "",
  disabled = false,
  placement = "auto",
  searchable = false,
  searchPlaceholder = "Search…",
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value);
  const filteredOptions =
    searchable && query.trim()
      ? options.filter((option) =>
          option.label.toLowerCase().includes(query.trim().toLowerCase()),
        )
      : options;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    if (searchable) {
      const frame = window.requestAnimationFrame(() => {
        searchRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;

    function onDocClick(event: MouseEvent) {
      const target = event.target as Node;
      if (
        rootRef.current?.contains(target) ||
        listRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    function onReposition() {
      updateCoords();
    }

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);

    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, options.length, placement]);

  function updateCoords() {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const estimatedHeight = Math.min(240, options.length * 42 + 8);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    let nextPlacement: "top" | "bottom" = "bottom";
    if (placement === "top" || placement === "bottom") {
      nextPlacement = placement;
    } else {
      nextPlacement =
        spaceBelow < estimatedHeight && spaceAbove > spaceBelow
          ? "top"
          : "bottom";
    }

    setCoords({
      width: rect.width,
      left: rect.left,
      top:
        nextPlacement === "top"
          ? rect.top - 6
          : rect.bottom + 6,
      placement: nextPlacement,
    });
  }

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updateCoords();
  }, [open, options.length, placement]);

  const menu =
    mounted && open && coords
      ? createPortal(
          <div
            ref={listRef}
            className="fixed z-[100] overflow-hidden rounded-xl border border-border bg-white shadow-[0_12px_30px_rgba(5,28,61,0.12)]"
            style={{
              width: coords.width,
              left: coords.left,
              top: coords.placement === "top" ? undefined : coords.top,
              bottom:
                coords.placement === "top"
                  ? window.innerHeight - coords.top
                  : undefined,
            }}
          >
            {searchable ? (
              <div className="border-b border-border p-2">
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                  onKeyDown={(event) => event.stopPropagation()}
                />
              </div>
            ) : null}
            <ul
              id={listId}
              role="listbox"
              className="max-h-60 overflow-auto py-1"
            >
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-2.5 text-sm text-muted">No matches</li>
              ) : (
                filteredOptions.map((option) => {
                  const isSelected = option.value === value;
                  return (
                    <li
                      key={option.value}
                      role="option"
                      aria-selected={isSelected}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChange(option.value);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-surface ${
                          isSelected
                            ? "bg-primary-soft font-semibold text-primary"
                            : "font-medium text-navy"
                        }`}
                      >
                        <span className="truncate">{option.label}</span>
                        {isSelected ? (
                          <CheckIcon className="h-4 w-4 shrink-0" />
                        ) : null}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={`relative block ${className}`}>
      {label ? (
        <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      ) : null}

      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border bg-surface px-3 text-left text-sm outline-none transition ${
          open
            ? "border-primary bg-white ring-2 ring-primary/15"
            : "border-border hover:bg-white"
        } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
      >
        <span className={selected ? "truncate text-navy" : "truncate text-muted"}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronIcon
          className={`h-4 w-4 shrink-0 text-muted transition ${
            open
              ? coords?.placement === "top"
                ? ""
                : "rotate-180"
              : "rotate-0"
          }`}
        />
      </button>

      {menu}
    </div>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden>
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

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden>
      <path
        d="M4.5 10.5 8 14l7.5-8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
