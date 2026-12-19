/** Client-side amount helpers: thousand commas + 2 decimal places (kobo). */

export function parseAmount(value: string | number | null | undefined): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (value == null) return null;
  const cleaned = String(value).replace(/,/g, "").trim();
  if (!cleaned) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : null;
}

/** Format for display: `1,234.50` (always 2 decimal places). */
export function formatAmount(
  value: string | number | null | undefined,
  options?: { fallback?: string },
): string {
  const amount = parseAmount(value);
  if (amount == null) return options?.fallback ?? "0.00";
  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Format with currency symbol, e.g. `₦1,234.50` for NGN. */
export function formatMoney(
  value: string | number | null | undefined,
  currency = "NGN",
  options?: { fallback?: string },
): string {
  const amount = parseAmount(value);
  const code = (currency || "NGN").trim() || "NGN";
  if (amount == null) {
    return options?.fallback ?? (code === "NGN" ? "₦0.00" : `${code} 0.00`);
  }
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${formatAmount(amount)}`;
  }
}

/**
 * Compact currency display for stat cards, e.g. `₦483.5K`, `₦500.2M`, `₦1.2B`.
 * Amounts under 1,000 use the standard `formatMoney` display (`₦0.00`).
 */
export function formatCompactMoney(
  value: string | number | null | undefined,
  currency = "NGN",
  options?: { fallback?: string },
): string {
  const amount = parseAmount(value);
  const code = (currency || "NGN").trim() || "NGN";
  if (amount == null) {
    return options?.fallback ?? (code === "NGN" ? "₦0.00" : `${code} 0.00`);
  }
  if (Math.abs(amount) < 1000) {
    return formatMoney(amount, code, options);
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
      notation: "compact",
      compactDisplay: "short",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? "-" : "";
    const prefix = code === "NGN" ? "₦" : `${code} `;
    if (abs >= 1e12) return `${sign}${prefix}${(abs / 1e12).toFixed(2)}T`;
    if (abs >= 1e9) return `${sign}${prefix}${(abs / 1e9).toFixed(2)}B`;
    if (abs >= 1e6) return `${sign}${prefix}${(abs / 1e6).toFixed(2)}M`;
    return `${sign}${prefix}${(abs / 1e3).toFixed(2)}K`;
  }
}

/**
 * Live input formatter: keeps commas while typing and caps decimals at 2.
 * Allows a trailing `.` so users can enter kobo.
 */
export function formatAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, "");
  if (!cleaned) return "";

  const firstDot = cleaned.indexOf(".");
  let intDigits: string;
  let decDigits: string | null = null;
  let trailingDot = false;

  if (firstDot === -1) {
    intDigits = cleaned;
  } else {
    intDigits = cleaned.slice(0, firstDot) || "0";
    const after = cleaned.slice(firstDot + 1).replace(/\./g, "");
    if (cleaned.endsWith(".") && after.length === 0) {
      trailingDot = true;
      decDigits = "";
    } else {
      decDigits = after.slice(0, 2);
    }
  }

  // Drop leading zeros except a lone 0 before decimals.
  intDigits = intDigits.replace(/^0+(?=\d)/, "");
  if (!intDigits) intDigits = "0";

  const withCommas = intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (trailingDot) return `${withCommas}.`;
  if (decDigits != null) return `${withCommas}.${decDigits}`;
  return withCommas;
}

/** Normalize a formatted input to an API string with 2 decimals (`1234.50`). */
export function toApiAmount(value: string | number | null | undefined): string | null {
  const amount = parseAmount(value);
  if (amount == null) return null;
  return (Math.round(amount * 100) / 100).toFixed(2);
}

/** Normalize a formatted input to a number with 2 decimal places. */
export function toApiAmountNumber(
  value: string | number | null | undefined,
): number | null {
  const amount = parseAmount(value);
  if (amount == null) return null;
  return Math.round(amount * 100) / 100;
}
