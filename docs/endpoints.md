# Endpoints — Puku Prints V3

> **Discipline:** every time an HTTP endpoint is added, modified, or removed, **update this file in the same change**. This is the canonical list — code search is a fallback, not the source of truth.
>
> **V3 Note:** Backend endpoints are **100% identical to V2**. This file is replicated verbatim from V2 with V3 context notes added.

---

## Conventions

- Base URL (local dev): `http://localhost:4000`
- All JSON. Errors return `{ error: { code, message, details? } }` with appropriate status.
- Storefront routes need an `X-Tenant-Slug: <slug>` header (or a mapped hostname).
  - Niche 1 (Premium Art): `X-Tenant-Slug: puku-prints`
  - Niche 2 (NSFW): `X-Tenant-Slug: puku-nsfw`
- Authenticated routes need `Authorization: Bearer <jwt>`.
- Successful mutations return the created/updated resource; deletions return `204`.
- Cart routes accept an **optional** bearer JWT. Without it, the guest cart is tracked
  via an `httpOnly` cookie (`puku_cart`); the browser must send `credentials: "include"`.
  On first authenticated request the guest cart is merged into the user's cart.

Status legend in the right column:
🟢 implemented &nbsp; 🟡 partial &nbsp; 🔴 planned (not yet built)

---

## Health

| Method | Path | Auth | Notes | Status |
|---|---|---|---|---|
| GET | `/health` | – | Liveness probe; uptime + status | 🟢 |
| GET | `/health/ready` | – | Readiness probe; DB + Redis pings; 503 if any check fails | 🟢 |

---

## Auth (`/v1/auth/*`)

All auth routes resolve a tenant via `X-Tenant-Slug` (or hostname) and bind the new session to that tenant's membership.

| Method | Path | Auth | Notes | Status |
|---|---|---|---|---|
| POST | `/v1/auth/register` | – | Body: `{ email, password, name? }`. Creates user + customer membership for the resolved tenant. Returns `{ accessToken, refreshToken, expiresIn, tokenType }`. | 🟢 |
| POST | `/v1/auth/login` | – | Body: `{ email, password }`. Auto-links user as customer to the resolved tenant if not already a member. | 🟢 |
| POST | `/v1/auth/refresh` | – | Body: `{ refreshToken }`. Rotates: revokes the presented token and issues a new pair. | 🟢 |
| POST | `/v1/auth/logout` | – | Body: `{ refreshToken }`. Revokes the session. Returns `204`. | 🟢 |
| POST | `/v1/auth/send-code` | – | Body: `{ identifier }` (email or E.164 phone). Creates a 6-digit OTP stored in `VerificationCode`. In dev, code is printed to terminal. Returns `{ message, isNewUser, expiresIn }`. | 🟢 |
| POST | `/v1/auth/verify-code` | – | Body: `{ identifier, code, name? }`. Validates OTP (max 5 attempts, 10-min TTL). Creates user if new (name optional). Returns `{ accessToken, refreshToken, expiresIn, tokenType, user }`. | 🟢 |

---

## Storefront (`/v1/storefront/*`)

Public-but-tenant-scoped. All routes require the `X-Tenant-Slug` header (or a mapped hostname).

| Method | Path | Auth | Notes | Status |
|---|---|---|---|---|
| GET | `/v1/storefront/tenant` | – | Returns `{ slug, name, domain, theme }` for the resolved tenant. | 🟢 |
| GET | `/v1/storefront/categories` | – | Returns `{ items: Category[] }`. Each category includes `tagline`, `description`, `coverImage`, `accent`, `siteUrl`, and `productCount`. | 🟢 |
| GET | `/v1/storefront/categories/:slug` | – | Returns a single category including `siteUrl`. | 🟢 |
| GET | `/v1/storefront/products` | – | Query params: `category` (slug), `q`, `cursor`, `limit` (default 24, max 60). Returns `{ items, nextCursor }`. | 🟢 |
| GET | `/v1/storefront/products/:slug` | – | Returns full product detail incl. description and attributes. | 🟢 |
| POST | `/v1/storefront/cart` | optional | Add item to (or create) a cart. Body: `{ productId: uuid, qty: int }`. Guest carts tracked via `puku_cart` httpOnly cookie; merge happens on first authenticated call. Returns full cart payload `{ id, currency, expiresAt, items[] }`. | 🟢 |
| GET | `/v1/storefront/cart` | optional | Read the current cart. Returns `{ id, currency, items[] }` (or `{ id: null, items: [] }` if none). Also triggers guest→auth merge if both cookie and bearer are present. | 🟢 |
| PUT | `/v1/storefront/cart/items/:productId` | optional | Body: `{ qty: int }`. Update quantity for a line item. `qty=0` removes the item. Returns updated cart payload. | 🟢 |
| DELETE | `/v1/storefront/cart/items/:productId` | optional | Remove a line item. Returns `204`. | 🟢 |
| GET | `/v1/storefront/orders/me` | bearer | Returns the authenticated user's past orders for this tenant. Query: `cursor`, `limit` (default 20, max 50). Returns `{ items, nextCursor }`. | 🟢 |
| GET | `/v1/storefront/orders/:id` | bearer | Returns full detail for a single order owned by the authenticated user. Includes `items[]`, `shipping`, `billing`, `paymentRef`. Returns 404 if not found or not owned by the caller. | 🟢 |
| POST | `/v1/storefront/checkout` | bearer | Body: `{ shipping: ShippingAddress }`. Validates cart is non-empty, creates a `PENDING` `Order` + `OrderItem` rows from the active cart, clears the cart. Returns `{ orderId, totalCents, currency }`. TODO: create Stripe PaymentIntent and return `clientSecret` once keys are configured. | 🟢 |

---

## Admin (`/v1/admin/*`)

Requires bearer JWT issued for an `ADMIN` or `SUPERADMIN` membership.

For per-tenant endpoints the tenant is resolved from the `tid` claim in the JWT.
SUPERADMIN can override with `?tenantId=<uuid>`.

| Method | Path | Auth | Notes | Status |
|---|---|---|---|---|
| GET | `/v1/admin/me` | bearer | Returns the authenticated user + memberships (with tenant info). | 🟢 |
| GET | `/v1/admin/tenants` | bearer | List all tenants (super-admin / cross-tenant view). | 🟢 |
| POST | `/v1/admin/tenants` | bearer | Body: `{ slug, name, domain?, theme? }`. Creates a new tenant. Writes `tenant.create` AuditLog. | 🟢 |
| GET | `/v1/admin/tenants/:id/products` | bearer | List products for a specific tenant. | 🟢 |
| POST | `/v1/admin/tenants/:id/products` | bearer | Body: full Product create payload. Creates a product on that tenant. Writes `product.create` AuditLog. | 🟢 |
| GET | `/v1/admin/orders` | bearer | List orders for a tenant. Query: `tenantId?`, `status?`, `cursor`, `limit` (default 25, max 100). Returns `{ items, nextCursor }`. | 🟢 |
| GET | `/v1/admin/customers` | bearer | List CUSTOMER-role memberships with user details. Query: `tenantId?`, `cursor`, `limit` (default 25, max 100). Returns `{ items, nextCursor }`. | 🟢 |
| GET | `/v1/admin/audit` | bearer | Append-only audit log. Query: `tenantId?`, `cursor`, `limit` (default 50, max 100). Returns `{ items, nextCursor }`. | 🟢 |

---

## Webhooks

| Method | Path | Auth | Notes | Status |
|---|---|---|---|---|
| POST | `/v1/webhooks/stripe` | signed | Stripe event handler — source of truth for payment status. Raw body (`Buffer`), `stripe-signature` header verification via `STRIPE_WEBHOOK_SECRET`. Handles `payment_intent.succeeded` (marks order `PAID`) and `payment_intent.payment_failed`. Returns 503 if Stripe env vars are not set. | 🟢 |

---

## Notes for future endpoints

- Versioning: bump to `/v2/...` only on breaking shape changes; additive fields don't need a new version.
- For any new admin write, also write an audit log row (`AuditLog` model) with actor, target, and a JSON diff.
- Long-running operations should return `202 Accepted` with a job id, not block the request.
- Pagination is cursor-based by `id` (descending, stable). Don't add offset pagination — it doesn't scale.
