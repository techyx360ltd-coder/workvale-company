"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let scrollLocks = 0;

function lockBodyScroll() {
  scrollLocks += 1;
  if (scrollLocks === 1) document.body.style.overflow = "hidden";
  return () => {
    scrollLocks -= 1;
    if (scrollLocks === 0) document.body.style.overflow = "";
  };
}

type DialogFrameProps = {
  labelledBy: string;
  describedBy?: string;
  onDismiss: () => void;
  dismissible: boolean;
  panelClassName: string;
  role?: "dialog" | "alertdialog";
  children: ReactNode;
};

/**
 * Overlay + panel with dialog semantics, Esc to dismiss, a Tab focus trap,
 * focus restore on close and body scroll lock (nesting-safe).
 */
function DialogFrame({
  labelledBy,
  describedBy,
  onDismiss,
  dismissible,
  panelClassName,
  role = "dialog",
  children,
}: DialogFrameProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) {
      const preferred = panel.querySelector<HTMLElement>("[data-autofocus]");
      (preferred ?? panel).focus({ preventScroll: true });
    }
    const unlock = lockBodyScroll();
    return () => {
      unlock();
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      if (dismissible) onDismiss();
      return;
    }
    if (event.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(FOCUSABLE),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (focusable.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onKeyDown={onKeyDown}
    >
      <div
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-hidden
        onClick={dismissible ? onDismiss : undefined}
      />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`relative w-full rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] outline-none animate-soft-scale ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );
}

export type ModalSize = "sm" | "md" | "lg" | "xl";

const sizeClass: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
};

type ModalProps = {
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Sticky action row under the scrollable body. */
  footer?: ReactNode;
  size?: ModalSize;
  /** Set false while a request is in flight to block Esc, backdrop and the close button. */
  dismissible?: boolean;
  bodyClassName?: string;
};

export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  size = "md",
  dismissible = true,
  bodyClassName = "p-6",
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <DialogFrame
      labelledBy={titleId}
      describedBy={description ? descriptionId : undefined}
      onDismiss={onClose}
      dismissible={dismissible}
      panelClassName={`flex max-h-[90vh] flex-col overflow-hidden ${sizeClass[size]}`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-semibold text-navy">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="mt-1 text-sm text-muted">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={!dismissible}
          className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy disabled:opacity-50"
          aria-label="Close"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>
        {children}
      </div>
      {footer ? (
        <div className="flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4">
          {footer}
        </div>
      ) : null}
    </DialogFrame>
  );
}

type ConfirmDialogProps = {
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  busyLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Extra content between the description and the actions (e.g. a reason field). */
  children?: ReactNode;
  confirmDisabled?: boolean;
};

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "primary",
  busy = false,
  busyLabel = "Working…",
  onConfirm,
  onCancel,
  children,
  confirmDisabled = false,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <DialogFrame
      role="alertdialog"
      labelledBy={titleId}
      describedBy={description ? descriptionId : undefined}
      onDismiss={onCancel}
      dismissible={!busy}
      panelClassName="max-w-md p-6"
    >
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        {title}
      </h2>
      {description ? (
        <div id={descriptionId} className="mt-2 text-sm text-muted">
          {description}
        </div>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          data-autofocus={tone === "danger" ? "" : undefined}
          className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy || confirmDisabled}
          data-autofocus={tone === "danger" ? undefined : ""}
          className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
            tone === "danger"
              ? "bg-danger hover:opacity-90"
              : "bg-primary hover:bg-primary-hover"
          }`}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </DialogFrame>
  );
}

type PromptDialogProps = {
  title: ReactNode;
  description?: ReactNode;
  label: string;
  placeholder?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  required?: boolean;
  minLength?: number;
  busy?: boolean;
  busyLabel?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
};

export function PromptDialog({
  title,
  description,
  label,
  placeholder,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "primary",
  required = false,
  minLength = 0,
  busy = false,
  busyLabel = "Working…",
  onConfirm,
  onCancel,
}: PromptDialogProps) {
  const [value, setValue] = useState("");
  const inputId = useId();
  const trimmed = value.trim();
  const invalid = (required && trimmed.length === 0) || (minLength > 0 && trimmed.length < minLength);

  return (
    <ConfirmDialog
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      tone={tone}
      busy={busy}
      busyLabel={busyLabel}
      confirmDisabled={invalid}
      onCancel={onCancel}
      onConfirm={() => onConfirm(trimmed)}
    >
      <label htmlFor={inputId} className="block text-sm font-medium text-navy">
        {label}
      </label>
      <textarea
        id={inputId}
        rows={3}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        data-autofocus=""
        className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </ConfirmDialog>
  );
}
