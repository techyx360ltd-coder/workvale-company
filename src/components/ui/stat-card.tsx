import type { ReactNode } from "react";

export type StatTone = "muted" | "success" | "warning" | "danger" | "info";

const toneClass: Record<StatTone, string> = {
  muted: "text-muted",
  success: "text-primary",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-[#1769ad]",
};

type StatCardProps = {
  label: ReactNode;
  /** Numbers are rendered with thousand separators. */
  value: ReactNode;
  hint?: ReactNode;
  tone?: StatTone;
  /** Native tooltip on the value, e.g. the exact amount behind a compact figure. */
  title?: string;
};

export function StatCard({
  label,
  value,
  hint,
  tone = "muted",
  title,
}: StatCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p
        className="mt-1 text-2xl font-bold tracking-tight text-navy sm:text-3xl"
        title={title}
      >
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {hint != null && hint !== "" ? (
        <p className={`mt-2 text-xs font-medium ${toneClass[tone]}`}>{hint}</p>
      ) : null}
    </article>
  );
}
