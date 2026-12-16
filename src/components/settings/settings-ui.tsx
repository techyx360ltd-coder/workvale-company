"use client";

import type { ReactNode } from "react";

export function SettingsPanelHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="border-b border-border px-6 py-5 sm:px-8">
      <h2 className="text-lg font-semibold text-navy">{title}</h2>
      <p className="mt-1.5 max-w-3xl text-sm text-muted">{description}</p>
    </div>
  );
}

export function SettingsPanelBody({ children }: { children: ReactNode }) {
  return <div className="space-y-6 px-6 py-6 sm:px-8">{children}</div>;
}

export function SettingsActions({
  onSave,
  onCancel,
  saveLabel = "Save Changes",
  busy,
}: {
  onSave: () => void;
  onCancel: () => void;
  saveLabel?: string;
  busy?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2 border-t border-border px-6 py-4 sm:px-8">
      <button
        type="button"
        onClick={onSave}
        disabled={busy}
        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
      >
        {busy ? "Saving…" : saveLabel}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-70"
      >
        Cancel
      </button>
    </div>
  );
}

export function NoteBanner({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
      {children}
    </div>
  );
}

export function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-xl border border-border bg-white px-4 py-3 ${
        disabled ? "opacity-70" : ""
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs text-muted">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          onChange(!checked);
        }}
        className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:cursor-not-allowed ${
          checked ? "bg-primary" : "bg-border"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  );
}

export function CheckboxGroup({
  label,
  options,
  values,
  onChange,
  optionLabels,
}: {
  label: string;
  options: readonly string[];
  values: string[];
  onChange: (values: string[]) => void;
  optionLabels?: Record<string, string>;
}) {
  function toggle(option: string) {
    if (values.includes(option)) {
      onChange(values.filter((value) => value !== option));
      return;
    }
    onChange([...values, option]);
  }

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-navy">{label}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const checked = values.includes(option);
          return (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-navy"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(option)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
              />
              <span>{optionLabels?.[option] ?? option}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export function StatDisplay({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <article className="rounded-xl border border-border bg-surface/60 p-4">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">
        {label}
      </p>
      <p className="mt-1.5 text-lg font-semibold text-navy">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </article>
  );
}
