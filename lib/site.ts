/**
 * Public base URL of the store, with no trailing slash.
 *
 * Order: an explicit NEXTAUTH_URL (set it once a custom domain is in use),
 * then the Vercel production domain, then the current preview domain, then
 * local development. Without this fallback, deployed pages would advertise
 * http://localhost:3000 in link previews, canonical URLs and the sitemap.
 */
export function siteUrl(path = ""): string {
  const explicit = process.env.NEXTAUTH_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "") + path;
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) return `https://${production.replace(/\/+$/, "")}` + path;
  const current = process.env.VERCEL_URL?.trim();
  if (current) return `https://${current.replace(/\/+$/, "")}` + path;
  return "http://localhost:3000" + path;
}
