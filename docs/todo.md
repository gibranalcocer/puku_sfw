# TODO — Puku Prints V3 Pending Work & Future Plans

> **Discipline:** any non-trivial change to this repo updates this file. Add planned items, tick or remove finished ones.

---

## Migration Phases (V2 → V3) — COMPLETE

### Phase 1: Knowledge Ingestion & Documentation Scaffolding ✅
- [x] Read all V2 .md files (CLAUDE.md, README.md, architecture.md, endpoints.md, navigation_guide.md, todo.md)
- [x] Scaffold V3 directory structure
- [x] Write updated CLAUDE.md (bi-niche context)
- [x] Write updated README.md (bi-niche context)
- [x] Write updated docs/architecture.md (bi-niche model, dark theme system, video hero)
- [x] Write updated docs/endpoints.md (identical backend, V3 tenant slugs noted)
- [x] Write updated docs/navigation_guide.md (V3 frontend component map)
- [x] Write this docs/todo.md with Phase 2 and Phase 3 checkboxes

### Phase 2: Strict Backend Replication ✅
- [x] Copy entire backend source code from V2 to V3
- [x] Copy prisma schema and seed (unchanged)
- [x] Copy all backend src modules (health, auth, storefront, admin)
- [x] Copy backend config, lib, middleware
- [x] Copy backend package.json, tsconfig.json
- [x] Copy docker-compose.yml, .env.example, start.command, stop.command
- [x] Self-audit: verify zero logic/schema changes in backend transfer

### Phase 3: Frontend Overhaul & Initialization ✅
- [x] Scaffold V3 Next.js 14 frontend
- [x] Install frontend dependencies (package.json)
- [x] Write tailwind.config.ts with V3 dark gold design tokens
- [x] Write globals.css with V3 base styles
- [x] Build VideoHero.tsx — fullscreen background video (autoPlay, muted, loop, playsInline)
- [x] Build Header.tsx — dark floating nav with gold accents
- [x] Build Footer.tsx — dark multi-col footer
- [x] Build NicheGrid.tsx + NicheCard.tsx — dual niche bento layout
- [x] Build ProductCard.tsx — dark theme product cards
- [x] Build Marquee.tsx — dark scrolling band
- [x] Build CTABanner.tsx — dark CTA section
- [x] Build AgeGate.tsx — NSFW age verification modal
- [x] Build AuthModal.tsx — OTP auth sheet
- [x] Build Cursor.tsx — gold custom cursor
- [x] Build Reveal.tsx — scroll reveal wrapper
- [x] Build ScrollCanvas.tsx + ScrollSection.tsx + TiltCard.tsx + DepthAtmosphere.tsx — CSS 3D scroll system
- [x] Write lib/api.ts — typed fetch wrappers
- [x] Write lib/sites.ts — bi-niche routing
- [x] Write lib/logger.ts — debug logger
- [x] Write context/AuthContext.tsx
- [x] Write context/CartContext.tsx (localStorage persistence)
- [x] Write app/layout.tsx — root layout
- [x] Write app/page.tsx — V3 homepage (video hero + dual niche cards + scroll 3D)
- [x] Write app/category/[slug]/page.tsx
- [x] Write app/product/[slug]/page.tsx
- [x] Write app/about/page.tsx, app/contact/page.tsx
- [x] Connect frontend to replicated backend APIs
- [x] Verify dark theme enforced throughout (no light/beige sections)

---

## Phase A: Commerce Core — ~3 weeks (May 12 → Jun 1)
*Blocks real transactions. Highest priority.*

### Backend
- [ ] **Cart endpoints** — `POST /v1/storefront/cart`, `GET /v1/storefront/cart`, `PUT /v1/storefront/cart/items/:productId`, `DELETE /v1/storefront/cart/items/:productId`. Guest (anonymous) + authenticated carts; merge on login.
- [ ] **Checkout endpoint** — `POST /v1/storefront/checkout` creates a Stripe PaymentIntent + PENDING order. Returns `{ orderId, clientSecret }`.
- [ ] **Stripe webhook** — `POST /v1/webhooks/stripe`. Signature verification, idempotency, marks order PAID, deducts inventory.
- [ ] **Order history endpoint** — `GET /v1/storefront/orders/me` (bearer required). Returns paginated past orders with status.
- [ ] **Real Postgres migrations** — switch from `prisma db push` to `prisma migrate dev` for production-ready migration history.

### Frontend
- [ ] **Cart drawer** — slide-over panel wired to CartContext + backend cart endpoints. Quantity edit, remove, item count badge on Header.
- [ ] **Checkout flow** — multi-step page: shipping address → order summary → Stripe Elements payment. Protected route (redirect to auth if unauthenticated).
- [ ] **Order confirmation page** — `/order/[id]` — shows order ID, summary, estimated delivery.
- [ ] **Account page** — `/account` — protected route; shows user info + order history.
- [ ] **Wire AddToCartButton** — component exists but not connected to CartContext.

---

## Phase B: Admin Panel — ~2 weeks (Jun 2 → Jun 15)
*Backend is ready. Pure frontend build.*

- [ ] **Scaffold `admin/`** — new Next.js app in the monorepo root.
- [ ] **Login page** — calls existing `/v1/auth/login`; stores JWT.
- [ ] **Dashboard** — orders by status, revenue today/this week (aggregate queries).
- [ ] **Products management** — list table with image thumbnails, add/edit/delete, image upload via presigned URL.
- [ ] **Category management** — list, add, edit (name, tagline, description, coverImage, `siteUrl`, accent, sortOrder).
- [ ] **Orders management** — filter by status, update status (PENDING → PAID → FULFILLED → CANCELLED), view line items + customer info.
- [ ] **Customers list** — paginated list with search.
- [ ] **Image upload pipeline** — `POST /v1/admin/uploads/presign` (new backend endpoint) → direct upload to R2/S3 → store URL.
- [ ] **Audit log writes** — add `AuditLog` row in every admin mutation (model exists, no writes implemented yet).

---

## Phase C: Content & Operations — ~2 weeks (Jun 16 → Jun 29)

- [ ] **OTP delivery via email** — integrate Resend (5 min setup). Replace `process.stdout.write` OTP print in `auth.ts`.
- [ ] **Order confirmation email** — send on Stripe webhook `payment_intent.succeeded`.
- [ ] **Welcome email** — send on first successful `verify-code` for a new user.
- [ ] **Age gate enforcement** — gate NSFW product images behind cookie-backed consent check in `app/category/[slug]/page.tsx`. Currently client-side stub only.
- [ ] **Auth guards** — redirect unauthenticated users from protected pages (`/account`, `/checkout`) to auth modal.
- [ ] **Real product images** — replace Unsplash placeholders in `seed.ts` with actual product photography.
- [ ] **Real hero video** — replace `frontend/public/videos/hero.mp4` placeholder with real brand footage.
- [ ] **Admin: missing endpoints** — `GET /v1/admin/orders`, `GET /v1/admin/customers`, `GET /v1/admin/audit`.

---

## Phase D: Discovery & SEO — ~1 week (Jun 30 → Jul 6)

- [ ] **Per-page meta tags** — `<title>`, `<meta description>`, Open Graph on product detail and category pages.
- [ ] **`sitemap.xml`** — generated from active products and categories (Next.js route handler).
- [ ] **`robots.txt`** — allow all except admin.
- [ ] **Google Search Console** — submit sitemap, verify domain ownership.
- [ ] **Analytics** — add Vercel Analytics or Plausible (privacy-friendly, one script tag).
- [ ] **Error boundaries + loading skeletons** — graceful degradation when API is slow or returns errors.
- [ ] **Search UI** — search bar in header → `/v1/storefront/products?q=...` → results page.

---

## Phase E: Deployment — ~1 week (Jul 7 → Jul 13)

- [ ] **Domain purchase** — `pukuprints.com` (or chosen name) via Namecheap/GoDaddy.
- [ ] **Backend hosting** — deploy Fastify API to Fly.io or Render. Set all env vars (DATABASE_URL, REDIS_URL, JWT_SECRET, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, CORS_ORIGINS).
- [ ] **Production database** — Neon or Railway Postgres. Run `prisma migrate deploy`. Run seed.
- [ ] **Production Redis** — Upstash (free tier covers our load).
- [ ] **DNS setup** — `pukuprints.com` → Vercel (main frontend), `api.pukuprints.com` → backend, `admin.pukuprints.com` → admin panel.
- [ ] **Frontend deploy** — Vercel project for `frontend/`. Set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_TENANT_SLUG=puku`, `NEXT_PUBLIC_HERO_VIDEO_URL`.
- [ ] **Admin deploy** — separate Vercel project for `admin/`.
- [ ] **Stripe live keys** — switch from test to live mode. Verify webhook endpoint + signature.
- [ ] **End-to-end smoke test** — place a real order, complete fulfillment flow.
- [ ] **Sentry** — one-line SDK init in both frontend and backend; source maps from Vercel.
- [ ] **UptimeRobot** — free uptime monitor on `api.pukuprints.com/health`.

---

## Phase F: Dedicated NSFW Frontend — ~1 week (Jul 14 → Jul 20)

- [ ] **Second tenant row** — add `puku-nsfw` tenant in DB (via admin panel).
- [ ] **Scaffold `frontend-nsfw/`** — new Next.js app; copy `frontend/`, retheme (purple/crimson accent, more aggressive dark palette).
- [ ] **Age gate as entry point** — mandatory before any content is visible; cookie-backed.
- [ ] **Set `siteUrl`** on the NSFW category in master tenant DB — main site homepage card auto-links to new domain without redeploy.
- [ ] **Deploy to `[nsfw-domain].com`** — separate Vercel project, `NEXT_PUBLIC_TENANT_SLUG=puku-nsfw`.
- [ ] **Discreet packaging notes** — checkout messaging, order emails for NSFW tenant.

---

## Phase G: Growth Infrastructure — ongoing post-launch (Jul 21+)

- [ ] **Search** — Meilisearch instance → `GET /v1/storefront/search` backend route → frontend search drawer.
- [ ] **Cross-frontend SSO** — shared parent-domain cookies (`.pukuprints.com`) once NSFW is on a subdomain. Only needed if users want one login for both.
- [ ] **Stripe Connect** — per-niche payouts if niches become financially independent P&Ls.
- [ ] **Behavioral analytics** — PostHog (simplest) or ClickHouse pipeline.
- [ ] **AI product descriptions** — Claude Haiku in a BullMQ worker (Redis already in stack). Admin triggers a draft; editor reviews.
- [ ] **Inventory alerts** — email admin when a product hits low-stock threshold.
- [ ] **Multi-region deployment** — Fly.io machines in additional regions when traffic justifies.
- [ ] **SOC 2 readiness** — audit log completeness, data retention policies, access reviews.

---

## Done

- [x] V2 → V3 Phase 1: Documentation scaffolding (bi-niche context)
- [x] V2 → V3 Phase 2: Backend replicated from V2 (Fastify, Prisma, Argon2id, rotating JWTs, Redis tenant cache)
- [x] V2 → V3 Phase 3: V3 dark frontend built — all components, pages, scroll 3D system, auth/cart context, connected to backend APIs
- [x] Roadmap audit (May 12 2026) — cross-referenced provided roadmap against actual project state; produced final phased roadmap A–G in docs/todo.md
