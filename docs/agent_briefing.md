# Agent Briefing — Puku Prints V3

> Hand this document to any new agent as its first message. It is fully self-contained — no prior conversation context is needed. After reading this, start executing Phase A immediately; do not re-explore unless a specific file is missing from what is described here.

---

## 1. What this project is

**Puku Prints V3** is a bi-niche SaaS commerce platform: one Fastify backend + Postgres + Redis powering two independent Next.js storefronts — Premium Art Prints (SFW) and NSFW Art Prints (age-gated). Users, sessions, and orders are global; each storefront is a tenant. The backend is complete for catalog and auth. The gap is cart, checkout, Stripe, and everything downstream.

**Working directory:** `/Volumes/Paritosh_Bot/Puku_prints_v3_NSFW/` (or the current git worktree root).

---

## 2. Repo layout

```
backend/
  src/
    config/env.ts          ← Zod-validated env vars (add STRIPE_SECRET_KEY here)
    lib/
      errors.ts            ← HttpError + helpers (badRequest, unauthorized, notFound…)
      logger.ts            ← debugLog("scope","event",{data}) gated on DEBUG_MODE
      prisma.ts            ← singleton PrismaClient
      redis.ts             ← singleton ioredis
      tokens.ts            ← signAccessToken / verifyAccessToken / newRefreshToken
    middleware/
      auth.ts              ← requireAuth(req) + requireRole(...roles)(req)
      tenant.ts            ← resolveTenant(req) — sets req.tenantId, req.tenantSlug
    modules/
      health.ts            ← GET /health, GET /health/ready
      auth.ts              ← register, login, send-code, verify-code, refresh, logout
      storefront.ts        ← tenant, categories, products — NO cart/checkout yet
      admin.ts             ← tenants CRUD, products CRUD, /admin/me
    index.ts               ← Fastify server bootstrap

  prisma/
    schema.prisma          ← Tenant, User, Membership, Session, VerificationCode,
                              Product, Category, Order, OrderItem, AuditLog, ApiToken
    seed.ts

frontend/                  ← Next.js 14 App Router, port 3001
  src/
    app/
      layout.tsx           ← Root layout (AuthProvider + CartProvider + Header + Footer)
      page.tsx             ← Homepage (VideoHero + NicheGrid)
      cart/page.tsx        ← PLACEHOLDER — static "Your cart is empty" page (needs full replacement)
      category/[slug]/
        page.tsx           ← Category + product grid. isNSFW detected but AgeGate NOT wired yet
        AgeGateWrapper.tsx ← Exists but unused in page.tsx
      product/[slug]/page.tsx ← Full product detail + AddToCartButton
      about/ contact/ collections/ ← Static pages
    components/
      AddToCartButton.tsx  ← Calls CartContext.addItem(); gold→green feedback. DONE.
      AgeGate.tsx          ← Cookie-based modal UI. DONE but not wired into category page.
      AuthModal.tsx        ← Full OTP send-code + verify-code flow wired to backend. DONE.
      Header.tsx           ← Cart badge (live count from CartContext). Auth modal trigger. DONE.
      [other UI components — all done, do not touch]
    context/
      AuthContext.tsx      ← login/logout/refresh. Stores refreshToken in localStorage. DONE.
      CartContext.tsx      ← localStorage-only cart reducer. NOT wired to any backend endpoint yet.
    lib/
      api.ts               ← Typed fetch wrappers for catalog endpoints. Add cart/checkout here.
      logger.ts            ← logger.debug/info/error (NEXT_PUBLIC_DEBUG_MODE gated)
      sites.ts             ← categoryHref() bi-niche routing helper. DONE.

docs/
  endpoints.md             ← CANONICAL endpoint list — update every time you add an endpoint
  todo.md                  ← Update checkboxes as work is completed
  architecture.md          ← High-level architecture — update for structural changes only
  navigation_guide.md      ← Repo map — update if you add new files or directories
```

---

## 3. Non-negotiable coding conventions

Read these before writing a single line of code. Violations must be fixed before committing.

### Backend
- **Every route** validates body/params/query with **Zod**.
- **Every tenant-scoped query** includes `tenantId: req.tenantId!` in the Prisma `where`.
- **Errors** use `HttpError` types from `src/lib/errors.ts` only. Never throw plain `Error` from a route, never leak stack traces.
- **Money** is always integer cents (`Int` in Prisma). Never floats.
- **Auth** on protected routes: call `requireAuth(req)` then `requireRole("ADMIN","SUPERADMIN")(req)`.
- **Debug logging**: every handler must call `debugLog("scope","event",{data})` at least once.
- **Schema changes**: `npx prisma db push` for local dev. Never hand-author migration files.
- **ES module imports**: always include `.js` extension (e.g. `import { x } from './lib/foo.js'`).
- **New admin write**: also write an `AuditLog` row — see schema for fields.
- **New env var**: add it to `backend/src/config/env.ts` Zod schema before using it.

### Frontend
- **Strictly Next.js 14 App Router**. SSR/ISR for public pages, `"use client"` only for interactive surfaces.
- **Styling**: Tailwind utility classes only. Design tokens are in `tailwind.config.ts`. No inline hex values — use token classes or CSS vars. No light/beige/white sections — the V3 aesthetic is dark throughout.
- **Debug logging**: every component interaction and API call uses `logger.debug("scope","event",{data})`.
- **New catalog API functions** go in `src/lib/api.ts`.
- **New auth API calls** (cart with token, checkout) must send `Authorization: Bearer ${accessToken}` and `X-Tenant-Slug` headers.
- **Images**: use Next.js `<Image>` component. Never raw `<img>`.
- **No new animation libraries** — Framer Motion + CSS 3D already in place.

---

## 4. How the auth + tenancy system works

- Frontend identifies itself to backend via `X-Tenant-Slug: puku` header (set in `frontend/src/lib/api.ts` and `AuthContext.tsx`).
- `resolveTenant(req)` in `backend/src/middleware/tenant.ts` resolves this to `req.tenantId` (UUID) cached in Redis 60s.
- Auth is OTP-based: `POST /v1/auth/send-code` → `POST /v1/auth/verify-code` → returns `{ accessToken, refreshToken, user }`.
- Access token: short-lived JWT (default 15 min) in memory (`AuthContext.state.accessToken`).
- Refresh token: 30-day rotating, stored in `localStorage` under key `puku_rt`.
- `AuthContext.login(tokens)` stores the refresh token and sets in-memory access token.
- For authenticated API calls: read `accessToken` from `useAuth()` and send as `Authorization: Bearer <token>`.

---

## 5. Prisma schema — key models for Phase A

```
Order {
  id, tenantId, userId (nullable), status (PENDING|PAID|FULFILLED|CANCELLED|REFUNDED),
  subtotalCents, totalCents, currency, shipping (Json), billing (Json),
  paymentRef (nullable), createdAt, updatedAt, items OrderItem[]
}

OrderItem {
  id, orderId, productId, qty, unitPriceCents
}

AuditLog {
  id, tenantId, actorId, action, target, diff (Json), ip, createdAt
}
```

There is **no `Cart` or `CartItem` model** in Prisma. Cart state lives in `localStorage` on the frontend via `CartContext`. When the user hits checkout, the frontend sends the cart contents as the POST body and the backend creates the Order + Stripe PaymentIntent in one atomic step.

---

## 6. Current state — what is DONE vs what is NOT

### Done (do not rewrite)
- Full auth system: register, OTP send/verify, refresh, logout — backend + frontend
- Full catalog: categories, products (list + detail) — backend + frontend
- Admin: tenant CRUD, product CRUD, `/admin/me`
- CartContext: localStorage reducer, hydration, addItem/removeItem/updateQty/clearCart
- AddToCartButton: wired to CartContext, inventory guard, visual feedback
- Cart count badge in Header
- AuthModal: full OTP flow wired to backend
- All UI components: VideoHero, Header, Footer, NicheGrid, NicheCard, ProductCard, Marquee, CTABanner, Cursor, Reveal, TiltCard, ScrollCanvas, ScrollSection
- All pages: homepage, category, product detail, about, contact, collections
- AgeGate component: cookie read/write, modal UI — just not wired into category page yet
- Dark design system: Tailwind tokens, globals.css, CSS 3D scroll system

### NOT done — Phase A priority order

#### A1. Backend — four cart endpoints (storefront.ts)
Not built at all. Must be added to `backend/src/modules/storefront.ts`.
There is no DB Cart model — cart is localStorage-only. These endpoints are **optional-auth**: they serve a logged-in user's merged view and are not strictly required before checkout. The checkout endpoint (A3) is the true blocker.

Add these to `storefront.ts`:
- `GET /v1/storefront/cart` — return current cart (from localStorage payload sent by client, or from session-backed store if you add a Cart model — simplest approach: skip server-side cart entirely and go straight to A3)
- `PUT /v1/storefront/cart/items/:productId` — update quantity
- `DELETE /v1/storefront/cart/items/:productId` — remove item

**Simplest valid approach:** skip server-side cart persistence entirely. The frontend already manages cart state in localStorage. Proceed directly to A3 (checkout endpoint), which receives the full cart in the POST body.

#### A2. Frontend — real cart page/drawer
`frontend/src/app/cart/page.tsx` is a static placeholder. Replace it with a real cart page that:
- Reads from `useCart()` context
- Lists CartItems with quantity controls and remove buttons
- Shows subtotal (use `formatMoney` from `api.ts`)
- Has a "Proceed to checkout" button linking to `/checkout`

#### A3. Backend — checkout endpoint
**This is the most critical item.** Add to `storefront.ts`:

```
POST /v1/storefront/checkout   (requires auth)
Body: {
  items: [{ productId: string, qty: number }],
  shipping: { name, line1, line2?, city, state, postalCode, country },
}
Returns: { orderId, clientSecret }   // Stripe PaymentIntent client secret
```

Logic:
1. `requireAuth(req)` — user must be logged in.
2. Validate body with Zod.
3. Fetch all products from DB, verify they exist, are ACTIVE, and have sufficient inventory.
4. Compute `subtotalCents` and `totalCents` (same for now — add shipping cost later).
5. Create Stripe PaymentIntent: `stripe.paymentIntents.create({ amount: totalCents, currency: "inr", metadata: { userId, tenantId } })`.
6. Create `Order` in Prisma with status `PENDING`, `paymentRef = paymentIntent.id`.
7. Return `{ orderId, clientSecret: paymentIntent.client_secret }`.

Add `stripe` package: `npm install stripe` in backend.
Add `STRIPE_SECRET_KEY` to `backend/src/config/env.ts` Zod schema.

#### A4. Backend — Stripe webhook
Add a new route (NOT in storefront.ts — add a new `webhooks.ts` module and register it in `index.ts`):

```
POST /v1/webhooks/stripe   (no auth, raw body, Stripe signature verification)
```

Logic on `payment_intent.succeeded` event:
1. Find `Order` by `paymentRef = paymentIntent.id`.
2. Update `Order.status` to `PAID`.
3. Decrement inventory for each `OrderItem`.
4. Write `AuditLog` row.

Stripe signature verification: use `stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET)`.
Add `STRIPE_WEBHOOK_SECRET` to env schema.
Register the webhook route **before** Fastify body parsing (needs raw body) or use `addContentTypeParser`.

#### A5. Frontend — checkout page
Create `frontend/src/app/checkout/page.tsx` — `"use client"` page:
- Step 1: Shipping address form (name, line1, city, state, postalCode, country)
- Step 2: Order summary (items + totals)
- Step 3: Stripe Elements payment form
- On submit: POST to `/v1/storefront/checkout` with Authorization header, get `clientSecret`, call `stripe.confirmPayment()`
- On success: redirect to `/orders/:orderId/confirmed`

Install Stripe in frontend: `npm install @stripe/stripe-js @stripe/react-stripe-js`.
Add `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` to frontend env.

#### A6. Frontend — order confirmation page
Create `frontend/src/app/orders/[id]/confirmed/page.tsx`:
- Static "Thank you" page with order ID
- Links to continue shopping

#### A7. Frontend — account + order history pages
Create `frontend/src/app/account/page.tsx` (protected — redirect to homepage if not logged in):
- Show user name/email
- List past orders (once `GET /v1/storefront/orders/me` is built)

Add to storefront.ts:
```
GET /v1/storefront/orders/me   (requires auth)
Returns: { items: Order[] }   // orders for req.auth.sub, scoped to tenantId
```

#### A8. Frontend — fix age gate wiring
In `frontend/src/app/category/[slug]/page.tsx`, the variable `isNSFW` is computed but only used to change the accent color. The `AgeGateWrapper` component exists but is never rendered.

Fix: in the category page, when `isNSFW === true`, render `<AgeGateWrapper />` inside the page (it is a client component so use a `"use client"` wrapper — already exists as `AgeGateWrapper.tsx`).

The `AgeGate` component already handles cookie read/write and the block/allow logic correctly. Just render it.

---

## 7. Phase A execution order

Work in this exact sequence — each item unblocks the next:

1. **A3 backend checkout endpoint** — the revenue blocker
2. **A4 backend Stripe webhook** — makes payments actually complete
3. **A2 frontend cart page** — real cart UI (can use localStorage cart, POST to checkout)
4. **A5 frontend checkout page** — Stripe Elements, calls A3
5. **A6 frontend order confirmation** — post-payment landing
6. **A7 backend orders/me + frontend account page** — order history
7. **A8 age gate wiring** — one-line fix in category page
8. **A1 backend cart endpoints** — optional server-side cart (lowest priority, skip if pressed for time)

---

## 8. Phase B (after Phase A is complete)

Admin panel — scaffold as `admin/` in the repo root as a new Next.js app.

Backend endpoints still needed before admin UI is useful:
- `GET /v1/admin/orders` — list orders with status filter
- `PATCH /v1/admin/orders/:id` — update order status
- `GET /v1/admin/customers` — list users/memberships for a tenant
- `GET /v1/admin/audit` — read audit log

Admin UI pages:
- `/` — Dashboard: revenue today/week, orders by status
- `/products` — table with add/edit/delete (backend endpoints already exist)
- `/orders` — table with status filter + detail drawer
- `/customers` — list
- `/categories` — list + edit (including `siteUrl` field — critical for NSFW graduation)

All admin routes must call `requireAuth(req)` + `requireRole("ADMIN","SUPERADMIN")(req)`.
Every admin mutation must write an `AuditLog` row (model exists, zero writes currently).

---

## 9. Phase C quick wins (do alongside A or B)

- **Wire age gate in category page** — 3-line change (see A8 above, highest bang-for-buck)
- **Audit log writes in admin.ts** — `admin.ts` has create/update product and create tenant but writes zero `AuditLog` rows. Add them.
- **Resend email for OTP** — In `backend/src/modules/auth.ts`, the `send-code` handler does `process.stdout.write(...)` to print the OTP. Replace with a real Resend API call. Install `resend` package. Add `RESEND_API_KEY` to env schema. Wrap in a try/catch so email failure doesn't block auth.

---

## 10. Environment variables reference

### Backend (`.env` / `backend/.env`)
```
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379
JWT_ACCESS_SECRET=<32+ char secret>
JWT_REFRESH_SECRET=<32+ char secret>
JWT_ACCESS_TTL=900
JWT_REFRESH_TTL=2592000
CORS_ORIGINS=http://localhost:3001
DEBUG_MODE=false
# Add these for Phase A:
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
# Add for Phase C:
RESEND_API_KEY=re_...
```

### Frontend (`.env.local` / `frontend/.env`)
```
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_TENANT_SLUG=puku
NEXT_PUBLIC_DEBUG_MODE=false
NEXT_PUBLIC_HERO_VIDEO_URL=/videos/hero.mp4
# Add for Phase A:
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

---

## 11. How to run locally

```bash
# Start Postgres + Redis
docker compose up -d

# Backend (port 4000)
cd backend && npm run dev

# Frontend (port 3001)
cd frontend && npm run dev
```

Backend health check: `curl http://localhost:4000/health`

---

## 12. Documentation discipline — required on every change

| If you… | Update… |
|---|---|
| Add or modify an API endpoint | `docs/endpoints.md` |
| Add a new module or file | `docs/navigation_guide.md` |
| Change architecture or core pattern | `docs/architecture.md` |
| Finish a task from this briefing | `docs/todo.md` (check the box) |

---

## 13. Patterns to copy exactly

### Adding a new storefront route (backend)

```typescript
// Inside storefrontRoutes(app: FastifyInstance):

const CheckoutBody = z.object({
  items: z.array(z.object({ productId: z.string().uuid(), qty: z.number().int().min(1) })),
  shipping: z.object({
    name: z.string().min(1).max(120),
    line1: z.string().min(1).max(200),
    city: z.string().min(1).max(100),
    state: z.string().min(1).max(100),
    postalCode: z.string().min(1).max(20),
    country: z.string().length(2),
  }),
});

app.post("/v1/storefront/checkout", async (req, reply) => {
  requireAuth(req);
  const body = CheckoutBody.parse(req.body);
  debugLog("checkout", "attempt", { userId: req.auth!.sub, itemCount: body.items.length });

  // ... business logic ...

  debugLog("checkout", "order-created", { orderId: order.id });
  return reply.code(201).send({ orderId: order.id, clientSecret });
});
```

### Authenticated frontend API call

```typescript
// In frontend/src/lib/api.ts or directly in a component:

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const TENANT_SLUG = process.env.NEXT_PUBLIC_TENANT_SLUG || "puku";

async function authedPost<T>(path: string, body: unknown, accessToken: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Tenant-Slug": TENANT_SLUG,
      "Authorization": `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message ?? `HTTP ${res.status}`);
  }
  return res.json();
}
```

### Writing an AuditLog row

```typescript
await prisma.auditLog.create({
  data: {
    tenantId: req.tenantId ?? null,
    actorId: req.auth?.sub ?? null,
    action: "order.paid",
    target: `order:${order.id}`,
    diff: { status: { from: "PENDING", to: "PAID" } },
    ip: req.ip ?? null,
  },
});
```

---

## 14. Anti-patterns — refuse to write these

- Floats for money (always integer cents)
- JWT-only auth without refresh tokens
- Frontend code that hardcodes a tenant slug or domain (use `NEXT_PUBLIC_TENANT_SLUG` env var)
- Per-tenant Postgres schema (shared schema + `tenant_id` discriminator only)
- Direct DB queries in workflow files without tenant filter
- Any light/white/beige UI section
- Any meaningful action without a `debugLog` / `logger.debug` call
- Trusting client redirects for payment success (webhook is the source of truth)
- Skipping Stripe signature verification on webhook route
- `--no-verify` git flag or bypassing pre-commit hooks

---

*Start with A3 (POST /v1/storefront/checkout). Everything else flows from there.*
