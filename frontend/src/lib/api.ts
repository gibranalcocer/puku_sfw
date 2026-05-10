// Server-side and client-side API client.
// Uses native fetch (Next.js automatically caches/revalidates server fetches).

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const TENANT_SLUG = process.env.NEXT_PUBLIC_TENANT_SLUG || "puku";

// ─────────────────────────────────────────────────────────────────
// Shared types — kept in sync with backend Zod / Prisma definitions.
// When adding new endpoints, also update docs/endpoints.md.
// ─────────────────────────────────────────────────────────────────

export type ProductImage = { url: string; alt?: string };

export type ProductListItem = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  compareAtCents: number | null;
  currency: string;
  images: ProductImage[];
  inventory: number;
  category: { slug: string; name: string } | null;
};

export type Product = ProductListItem & {
  description: string;
  attributes: Record<string, unknown>;
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  coverImage: string | null;
  accent: string | null;
  /** When set on the backend, this niche/category is its own website. */
  siteUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  productCount: number;
};

export type Tenant = {
  slug: string;
  name: string;
  domain: string | null;
  theme: { tagline?: string; primary?: string; accent?: string; background?: string; font?: string };
};

type FetchOpts = { revalidate?: number; cache?: RequestCache };

async function api<T>(path: string, opts: FetchOpts = {}): Promise<T> {
  const url = `${API_URL}${path}`;
  const res = await fetch(url, {
    headers: {
      "X-Tenant-Slug": TENANT_SLUG,
      Accept: "application/json",
    },
    next: opts.revalidate !== undefined ? { revalidate: opts.revalidate } : undefined,
    cache: opts.cache,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status} ${res.statusText} on ${path}: ${text.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

export const getTenant = () =>
  api<Tenant>("/v1/storefront/tenant", { revalidate: 60 });

export const getCategories = () =>
  api<{ items: Category[] }>("/v1/storefront/categories", { revalidate: 60 });

export const getCategory = (slug: string) =>
  api<Category>(`/v1/storefront/categories/${encodeURIComponent(slug)}`, { revalidate: 60 });

export const getProducts = (params: { category?: string; limit?: number; q?: string } = {}) => {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();
  return api<{ items: ProductListItem[]; nextCursor: string | null }>(
    `/v1/storefront/products${qs ? `?${qs}` : ""}`,
    { revalidate: 30 },
  );
};

export const getProduct = (slug: string) =>
  api<Product>(`/v1/storefront/products/${encodeURIComponent(slug)}`, { revalidate: 30 });

export function formatMoney(cents: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  } catch {
    return `${currency} ${(cents / 100).toFixed(0)}`;
  }
}
