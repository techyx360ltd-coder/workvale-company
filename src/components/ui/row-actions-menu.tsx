"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export type RowActionItem = {
  label: string;
  onClick: () => void;
  tone?: "default" | "warning" | "danger";
  separatorBefore?: boolean;
  disabled?: boolean;
};

type MenuCoords = {
  top: number;
  left: number;
  placement: "top" | "bottom";
};

type RowActionsMenuProps = {
  "aria-label": string;
  items: RowActionItem[];
  widthClassName?: string;
};

export function RowActionsMenu({
  "aria-label": ariaLabel,
  items,
  widthClassName = "w-48",
}: RowActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  function updateCoords() {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = menuRef.current?.offsetWidth ?? 192;
    const menuHeight =
      menuRef.current?.offsetHeight ?? items.length * 40 + 8;
    const gap = 8;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const placement: "top" | "bottom" =
      spaceBelow < menuHeight && spaceAbove > spaceBelow ? "top" : "bottom";

    const left = Math.min(
      Math.max(12, rect.right - menuWidth),
      window.innerWidth - menuWidth - 12,
    );
    const top = placement === "top" ? rect.top - gap : rect.bottom + gap;

    setCoords((prev) => {
      if (
        prev &&
        prev.left === left &&
        prev.top === top &&
        prev.placement === placement
      ) {
        return prev;
      }
      return { left, top, placement };
    });
  }

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updateCoords();
  }, [open, items.length]);

  useLayoutEffect(() => {
    if (!open || !coords || !menuRef.current) return;
    updateCoords();
  }, [open, coords, items.length]);

  useEffect(() => {
    if (!open) return;

    function onDocClick(event: MouseEvent) {
      const target = event.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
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
  }, [open, items.length]);

  const menu =
    mounted && open && coords
      ? createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            className={`fixed z-[100] overflow-hidden rounded-xl border border-border bg-white py-1 shadow-[0_12px_30px_rgba(5,28,61,0.12)] ${widthClassName}`}
            style={{
              left: coords.left,
              top: coords.placement === "top" ? undefined : coords.top,
              bottom:
                coords.placement === "top"
                  ? window.innerHeight - coords.top
                  : undefined,
            }}
          >
            {items.map((item) => (
              <div key={item.label}>
                {item.separatorBefore ? (
                  <div className="my-1 border-t border-border" />
                ) : null}
                <MenuItem
                  label={item.label}
                  tone={item.tone}
                  onClick={() => {
                    setOpen(false);
                    item.onClick();
                  }}
                />
              </div>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="rounded-lg border border-border px-2.5 py-1.5 text-navy hover:bg-surface"
      >
        ⋯
      </button>
      {menu}
    </div>
  );
}

function MenuItem({
  label,
  onClick,
  tone = "default",
}: {
  label: string;
  onClick: () => void;
  tone?: "default" | "warning" | "danger";
}) {
  const color =
    tone === "danger"
      ? "text-danger"
      : tone === "warning"
        ? "text-warning"
        : "text-navy";

  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`block w-full px-3 py-2 text-left text-sm font-medium hover:bg-surface ${color}`}
    >
      {label}
    </button>
  );
}
