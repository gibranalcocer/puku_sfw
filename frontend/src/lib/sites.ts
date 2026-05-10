/**
 * Bi-niche routing — architectural readiness.
 *
 * V3 is structured around exactly two niches:
 *   - "prints"  — Premium Art Prints (the SFW flagship)
 *   - "nsfw"    — NSFW / Adult Art Prints (age-gated)
 *
 * Each niche maps to a Category row on the backend. When a niche
 * graduates to its own dedicated domain, set Category.siteUrl on
 * the master tenant — the homepage card updates automatically.
 *
 * Backend `siteUrl` always wins; client-side overrides below are
 * for local dev / staging only.
 */

import type { Category } from "./api";

/** Optional client-side overrides — keyed by category slug. */
const CLIENT_SITE_OVERRIDES: Record<string, string> = {
  // Example — uncomment when spinning up the NSFW frontend locally:
  // nsfw: "http://localhost:3001",
};

/**
 * Resolves the URL a niche/category card should link to.
 *  1. Backend `siteUrl` (graduated standalone site)
 *  2. Local override map above
 *  3. In-app fallback `/category/:slug`
 */
export function categoryHref(category: Pick<Category, "slug" | "siteUrl">): string {
  if (category.siteUrl) return category.siteUrl;
  if (CLIENT_SITE_OVERRIDES[category.slug]) return CLIENT_SITE_OVERRIDES[category.slug]!;
  return `/category/${category.slug}`;
}

/**
 * Returns whether a niche's link points to an external site.
 * Used to render `target="_blank"` and an external icon.
 */
export function isExternalSite(category: Pick<Category, "slug" | "siteUrl">): boolean {
  if (category.siteUrl) return true;
  if (CLIENT_SITE_OVERRIDES[category.slug]) return true;
  return false;
}
