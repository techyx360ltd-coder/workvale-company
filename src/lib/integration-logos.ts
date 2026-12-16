/**
 * Resolves the logo URL for an integration.
 * Prefers the admin-uploaded Cloudinary URL; falls back to a local
 * brands-logos filename only when logoKey is explicitly set.
 */
export function resolveIntegrationLogoSrc(input: {
  logoUrl?: string | null;
  logoKey?: string | null;
}): string | null {
  const url = input.logoUrl?.trim();
  if (url) return url;

  const key = input.logoKey?.trim().replace(/^\/+/, "");
  if (!key) return null;
  if (/\.(png|jpe?g|webp|svg)$/i.test(key)) {
    return `/brands-logos/${key}`;
  }
  return null;
}
