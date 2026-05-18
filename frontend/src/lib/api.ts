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

export type OrderStatus = "PENDING" | "PAID" | "FULFILLED" | "CANCELLED" | "REFUNDED";

export type OrderItem = {
  id: string;
  qty: number;
  unitPriceCents: number;
  product: { id: string; slug: string; name: string; images: ProductImage[] };
};

export type Order = {
  id: string;
  status: OrderStatus;
  subtotalCents: number;
  totalCents: number;
  currency: string;
  shipping: Record<string, string>;
  createdAt: string;
  items: OrderItem[];
};

export type CheckoutPayload = {
  items: { productId: string; qty: number }[];
  shipping: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
};

export type CheckoutResponse = { orderId: string; clientSecret: string };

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

// ─────────────────────────────────────────────────────────────────
// Cart — client-side API calls (credentials: "include" for cookie-based guest carts)
// ─────────────────────────────────────────────────────────────────

export type CartItemResponse = {
  id: string;
  productId: string;
  qty: number;
  unitPriceCents: number;
  product: { slug: string; name: string; images: ProductImage[] };
};

export type CartResponse = {
  id: string | null;
  currency: string;
  expiresAt?: string;
  items: CartItemResponse[];
};

function cartHeaders(accessToken?: string | null): HeadersInit {
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Tenant-Slug": TENANT_SLUG,
  };
  if (accessToken) h["Authorization"] = `Bearer ${accessToken}`;
  return h;
}

export async function apiGetCart(accessToken?: string | null): Promise<CartResponse> {
  const res = await fetch(`${API_URL}/v1/storefront/cart`, {
    headers: cartHeaders(accessToken),
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Cart fetch failed: ${res.status}`);
  return res.json();
}

export async function apiAddToCart(
  productId: string,
  qty: number,
  accessToken?: string | null,
): Promise<CartResponse> {
  const res = await fetch(`${API_URL}/v1/storefront/cart`, {
    method: "POST",
    headers: cartHeaders(accessToken),
    credentials: "include",
    body: JSON.stringify({ productId, qty }),
  });
  if (!res.ok) throw new Error(`Add to cart failed: ${res.status}`);
  return res.json();
}

export async function apiUpdateCartQty(
  productId: string,
  qty: number,
  accessToken?: string | null,
): Promise<CartResponse> {
  const res = await fetch(`${API_URL}/v1/storefront/cart/items/${encodeURIComponent(productId)}`, {
    method: "PUT",
    headers: cartHeaders(accessToken),
    credentials: "include",
    body: JSON.stringify({ qty }),
  });
  if (!res.ok) throw new Error(`Update cart qty failed: ${res.status}`);
  return res.json();
}

export async function apiRemoveFromCart(
  productId: string,
  accessToken?: string | null,
): Promise<void> {
  await fetch(`${API_URL}/v1/storefront/cart/items/${encodeURIComponent(productId)}`, {
    method: "DELETE",
    headers: cartHeaders(accessToken),
    credentials: "include",
  });
}

// ─────────────────────────────────────────────────────────────────
// Orders — authenticated client-side fetches
// ─────────────────────────────────────────────────────────────────

export type OrderItem = {
  id: string;
  qty: number;
  unitPriceCents: number;
  product: { name: string; slug: string; images: ProductImage[] };
};

export type Order = {
  id: string;
  status: "PENDING" | "PAID" | "FULFILLED" | "CANCELLED" | "REFUNDED";
  subtotalCents: number;
  totalCents: number;
  currency: string;
  createdAt: string;
  items: OrderItem[];
};

export type ShippingAddress = {
  name: string;
  addressLine1: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
};

export type OrderDetail = Order & {
  shipping: ShippingAddress | null;
  billing: Record<string, unknown> | null;
  paymentRef: string | null;
};

export type CheckoutResult = {
  orderId: string;
  totalCents: number;
  currency: string;
};

function authedHeaders(accessToken: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-Tenant-Slug": TENANT_SLUG,
    Authorization: `Bearer ${accessToken}`,
  };
}

export async function getMyOrders(
  accessToken: string,
  params: { cursor?: string; limit?: number } = {},
): Promise<{ items: Order[]; nextCursor: string | null }> {
  const sp = new URLSearchParams();
  if (params.cursor) sp.set("cursor", params.cursor);
  if (params.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();
  const res = await fetch(
    `${API_URL}/v1/storefront/orders/me${qs ? `?${qs}` : ""}`,
    { headers: authedHeaders(accessToken), credentials: "include", cache: "no-store" },
  );
  if (!res.ok) throw new Error(`Orders fetch failed: ${res.status}`);
  return res.json();
}

export async function getOrder(id: string, accessToken: string): Promise<OrderDetail> {
  const res = await fetch(
    `${API_URL}/v1/storefront/orders/${encodeURIComponent(id)}`,
    { headers: authedHeaders(accessToken), credentials: "include", cache: "no-store" },
  );
  if (!res.ok) throw new Error(`Order fetch failed: ${res.status}`);
  return res.json();
}

export async function apiCheckout(
  shipping: ShippingAddress,
  accessToken: string,
): Promise<CheckoutResult> {
  const res = await fetch(`${API_URL}/v1/storefront/checkout`, {
    method: "POST",
    headers: authedHeaders(accessToken),
    credentials: "include",
    body: JSON.stringify({ shipping }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(body?.error?.message ?? `Checkout failed: ${res.status}`);
  }
  return res.json();
}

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

// ─────────────────────────────────────────────────────────────────
// Authenticated helpers — client-side only (need accessToken)
// ─────────────────────────────────────────────────────────────────

async function authedFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Tenant-Slug": TENANT_SLUG,
      Authorization: `Bearer ${accessToken}`,
      ...(init.headers as Record<string, string> | undefined),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: { message?: string } }).error?.message ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const authedPost = <T>(path: string, body: unknown, accessToken: string) =>
  authedFetch<T>(path, accessToken, { method: "POST", body: JSON.stringify(body) });

export const authedGet = <T>(path: string, accessToken: string) =>
  authedFetch<T>(path, accessToken);
