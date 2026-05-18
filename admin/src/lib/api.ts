import { clearTokens, getToken } from "./auth";
import { logger } from "./logger";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const TENANT_SLUG = "puku";

// ─────────────────────────────────────────────────────────────────
// Shared types — kept in sync with backend Prisma schema.
// ─────────────────────────────────────────────────────────────────

export type AdminUser = {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  status: string;
  memberships: Array<{
    id: string;
    role: "SUPERADMIN" | "ADMIN" | "STAFF" | "CUSTOMER";
    tenant: { id: string; slug: string; name: string };
  }>;
};

export type AdminTenant = {
  id: string;
  slug: string;
  name: string;
  domain: string | null;
  status: string;
  plan: string;
  theme: Record<string, unknown>;
  createdAt: string;
};

export type ProductImage = { url: string; alt?: string };

export type AdminProduct = {
  id: string;
  tenantId: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  currency: string;
  images: ProductImage[];
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  inventory: number;
  attributes: Record<string, unknown>;
  categoryId: string | null;
  category: { id: string; slug: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminOrder = {
  id: string;
  tenantId: string;
  userId: string | null;
  status: "PENDING" | "PAID" | "FULFILLED" | "CANCELLED" | "REFUNDED";
  subtotalCents: number;
  totalCents: number;
  currency: string;
  shipping: Record<string, unknown>;
  billing: Record<string, unknown>;
  paymentRef: string | null;
  items: Array<{
    id: string;
    productId: string;
    qty: number;
    unitPriceCents: number;
    product: { name: string; slug: string } | null;
  }>;
  createdAt: string;
  updatedAt: string;
};

export type AdminCustomer = {
  id: string;
  userId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  createdAt: string;
};

export type AuditLogEntry = {
  id: string;
  tenantId: string | null;
  actorId: string | null;
  action: string;
  target: string;
  diff: Record<string, unknown>;
  ip: string | null;
  createdAt: string;
};

export type StorefrontCategory = {
  id: string;
  slug: string;
  name: string;
};

export type CreateProductBody = {
  name: string;
  slug: string;
  description?: string;
  priceCents: number;
  compareAtCents?: number;
  currency?: string;
  inventory?: number;
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
  categoryId?: string;
};

// ─────────────────────────────────────────────────────────────────
// Core fetch wrapper
// ─────────────────────────────────────────────────────────────────

async function adminFetch<T>(
  path: string,
  opts: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Tenant-Slug": TENANT_SLUG,
    Accept: "application/json",
  };
  if (token && !opts.skipAuth) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const { skipAuth: _skip, ...fetchOpts } = opts;
  logger.debug("api", `${fetchOpts.method ?? "GET"} ${path}`);

  const res = await fetch(`${API_URL}${path}`, {
    ...fetchOpts,
    headers: { ...headers, ...fetchOpts.headers },
  });

  if (res.status === 401) {
    logger.error("api", "401 — clearing tokens and redirecting to /login", { path });
    clearTokens();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  if (res.status === 204) return undefined as T;

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const msg = `API ${res.status} ${res.statusText} on ${path}: ${text.slice(0, 200)}`;
    logger.error("api", msg);
    throw new Error(msg);
  }

  return res.json() as Promise<T>;
}

// ─────────────────────────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────────────────────────

export function login(email: string, password: string) {
  logger.debug("api", "login", { email });
  return adminFetch<{ accessToken: string; refreshToken: string; expiresIn: number; tokenType: string }>(
    "/v1/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }), skipAuth: true },
  );
}

// ─────────────────────────────────────────────────────────────────
// Admin — me + tenants
// ─────────────────────────────────────────────────────────────────

export function getMe() {
  return adminFetch<AdminUser>("/v1/admin/me");
}

export function getTenants() {
  return adminFetch<{ items: AdminTenant[] } | AdminTenant[]>("/v1/admin/tenants");
}

// ─────────────────────────────────────────────────────────────────
// Admin — products
// ─────────────────────────────────────────────────────────────────

export function getProducts(tenantId: string) {
  logger.debug("api", "getProducts", { tenantId });
  return adminFetch<{ items: AdminProduct[] } | AdminProduct[]>(
    `/v1/admin/tenants/${tenantId}/products`,
  );
}

export function createProduct(tenantId: string, body: CreateProductBody) {
  logger.debug("api", "createProduct", { tenantId, name: body.name });
  return adminFetch<AdminProduct>(`/v1/admin/tenants/${tenantId}/products`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ─────────────────────────────────────────────────────────────────
// Admin — orders / customers / audit
// ─────────────────────────────────────────────────────────────────

export function getOrders() {
  logger.debug("api", "getOrders");
  return adminFetch<{ items: AdminOrder[] } | AdminOrder[]>("/v1/admin/orders");
}

export function getCustomers() {
  logger.debug("api", "getCustomers");
  return adminFetch<{ items: AdminCustomer[] } | AdminCustomer[]>("/v1/admin/customers");
}

export function getAuditLog() {
  logger.debug("api", "getAuditLog");
  return adminFetch<{ items: AuditLogEntry[] } | AuditLogEntry[]>("/v1/admin/audit");
}

// ─────────────────────────────────────────────────────────────────
// Storefront — categories (for product form dropdown)
// ─────────────────────────────────────────────────────────────────

export function getStorefrontCategories() {
  logger.debug("api", "getStorefrontCategories");
  return adminFetch<{ items: StorefrontCategory[] }>("/v1/storefront/categories");
}

// ─────────────────────────────────────────────────────────────────
// Helper — normalise list responses (items array or bare array)
// ─────────────────────────────────────────────────────────────────

export function toArray<T>(res: { items: T[] } | T[]): T[] {
  return Array.isArray(res) ? res : res.items;
}
