const DEFAULT_SITE_URL = "https://ivandaleclarion.vercel.app";

/**
 * Resolves the canonical production site URL for metadata, robots, sitemap,
 * JSON-LD structured data, and /llms.txt.
 *
 * Priority:
 * 1. Explicit NEXT_PUBLIC_SITE_URL environment variable
 * 2. Vercel's automatic VERCEL_PROJECT_PRODUCTION_URL (always the production *.vercel.app domain)
 * 3. Default fallback
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const normalized = vercelProd.startsWith("http")
      ? vercelProd
      : `https://${vercelProd}`;
    return normalized.replace(/\/+$/, "");
  }

  return DEFAULT_SITE_URL;
}
