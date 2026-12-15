export const DEFAULT_PRIMARY = "#08BB1E";
export const DEFAULT_SECONDARY = "#051C3D";

/** Fixed WorkVale chrome colours — never overwritten by company branding. */
export const APP_NAVY = "#051C3D";
export const APP_FOREGROUND = "#051C3D";

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function hexToRgb(hex: string) {
  const cleaned = hex.trim().replace("#", "");
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((part) => `${part}${part}`)
          .join("")
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((value) => clampByte(value).toString(16).padStart(2, "0"))
    .join("")}`;
}

function mix(hex: string, toward: "white" | "black", amount: number) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const target = toward === "white" ? 255 : 0;
  return rgbToHex(
    rgb.r + (target - rgb.r) * amount,
    rgb.g + (target - rgb.g) * amount,
    rgb.b + (target - rgb.b) * amount,
  );
}

function normalizeHex(value: string | null | undefined, fallback: string) {
  const trimmed = value?.trim();
  if (!trimmed) return fallback;
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return hexToRgb(withHash) ? withHash.toUpperCase() : fallback;
}

/**
 * Apply company brand colours to accent tokens only.
 *
 * Structural chrome (`--navy`, `--foreground`) stays WorkVale navy so
 * sidebar labels, headings, and body copy do not pick up brand lemon/blue.
 * Brand colours drive buttons, links, rings, and other `primary` accents.
 */
export function applyBrandTheme(
  primaryColour?: string | null,
  secondaryColour?: string | null,
) {
  if (typeof document === "undefined") return;

  const primary = normalizeHex(primaryColour, DEFAULT_PRIMARY);
  const secondary = normalizeHex(secondaryColour, DEFAULT_SECONDARY);
  const root = document.documentElement;

  root.style.setProperty("--primary", primary);
  root.style.setProperty("--primary-hover", mix(primary, "black", 0.12));
  root.style.setProperty("--primary-mid", mix(primary, "black", 0.05));
  root.style.setProperty("--primary-deep", mix(primary, "black", 0.35));
  root.style.setProperty("--primary-soft", mix(primary, "white", 0.88));
  root.style.setProperty("--ring", primary);
  // Accent alias used by a few components; keep tied to brand primary.
  root.style.setProperty("--green", primary);
  // Optional secondary brand token for future secondary CTAs — not chrome.
  root.style.setProperty("--brand-secondary", secondary);

  // Lock structural chrome to the app palette (clears any older overrides).
  root.style.setProperty("--navy", APP_NAVY);
  root.style.setProperty("--foreground", APP_FOREGROUND);
}

export function readBrandThemeFromOrganisation(organisation: {
  primaryColour?: string | null;
  secondaryColour?: string | null;
} | null) {
  applyBrandTheme(
    organisation?.primaryColour,
    organisation?.secondaryColour,
  );
}
