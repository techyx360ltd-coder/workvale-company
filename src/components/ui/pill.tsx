import type { ReactNode } from "react";

export type PillTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent"
  | "navy"
  | "muted";

export const pillToneClass: Record<PillTone, string> = {
  success: "bg-primary-soft text-primary",
  warning: "bg-[#fff4e5] text-warning",
  danger: "bg-[#fdecee] text-danger",
  info: "bg-[#e8f4ff] text-[#1769ad]",
  accent: "bg-[#eef2ff] text-[#2857FF]",
  navy: "bg-[#e8eef8] text-navy",
  muted: "bg-surface text-muted",
};

type PillProps = {
  tone?: PillTone;
  children: ReactNode;
  className?: string;
};

/** Rounded status badge. Pages map their own statuses to a tone. */
export function Pill({ tone = "muted", children, className = "" }: PillProps) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${pillToneClass[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
