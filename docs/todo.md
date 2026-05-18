# TODO — Puku Prints V3 Pending Work & Future Plans

> **Discipline:** any non-trivial change to this repo updates this file. Add planned items, tick or remove finished ones.

---

## Migration Phases (V2 → V3)

### Phase 1: Knowledge Ingestion & Documentation Scaffolding
- [x] Read all V2 .md files (CLAUDE.md, README.md, architecture.md, endpoints.md, navigation_guide.md, todo.md)
- [x] Scaffold V3 directory structure
- [x] Write updated CLAUDE.md (bi-niche context)
- [x] Write updated README.md (bi-niche context)
- [x] Write updated docs/architecture.md (bi-niche model, dark theme system, video hero)
- [x] Write updated docs/endpoints.md (identical backend, V3 tenant slugs noted)
- [x] Write updated docs/navigation_guide.md (V3 frontend component map)
- [x] Write this docs/todo.md with Phase 2 and Phase 3 checkboxes

### Phase 2: Strict Backend Replication (No Modifications)
- [x] Copy entire backend source code from V2 to V3
- [x] Copy prisma schema and seed (unchanged)
- [x] Copy all backend src modules (health, auth, storefront, admin)
- [x] Copy backend config, lib, middleware
- [x] Copy backend package.json, tsconfig.json
- [x] Copy docker-compose.yml, .env.example, start.command, stop.command
- [x] Self-audit: verify zero logic/schema changes in backend transfer

### Phase 3: Frontend Overhaul & Initialization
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
- [x] Write lib/api.ts — typed fetch wrappers
- [x] Write lib/sites.ts — bi-niche routing
- [x] Write lib/logger.ts — debug logger
- [x] Write context/AuthContext.tsx
- [x] Write context/CartContext.tsx
- [x] Write app/layout.tsx — root layout
- [x] Write app/page.tsx — V3 homepage (video hero + dual niche cards)
- [x] Write app/category/[slug]/page.tsx
- [x] Write app/product/[slug]/page.tsx
- [x] Write app/about/page.tsx, app/contact/page.tsx
- [x] Connect frontend to replicated backend APIs
- [x] Verify dark theme enforced throughout (no light/beige sections)

---

## Now (next chunk of work post-migration)

### Backend
- [x] **Cart model** — `Cart` + `CartItem` added to schema, migration `20260512000000_add_cart` ready (apply when DB is running: `prisma migrate dev --name add-cart`).
- [x] **Cart endpoints** — `POST /GET /PUT /DELETE /v1/storefront/cart` with guest cookie + auth bearer + merge-on-login.
- [x] **Orders/me endpoint** — `GET /v1/storefront/orders/me` (bearer required, cursor-paginated).
- [x] **Admin orders/customers/audit** — `GET /v1/admin/orders`, `GET /v1/admin/customers`, `GET /v1/admin/audit`.
- [x] **Audit log writes** for every admin mutation (`tenant.create`, `product.create`).
- [x] **Checkout endpoint** — `POST /v1/storefront/checkout` creates PENDING order from cart; returns `{ orderId, totalCents, currency }`. TODO comment marks where Stripe PaymentIntent creation goes.
- [x] **Order detail endpoint** — `GET /v1/storefront/orders/:id` (bearer, user-scoped).
- [x] **Stripe webhook scaffold** — `POST /v1/webhooks/stripe` in `backend/src/modules/webhooks.ts`; verifies `stripe-signature`; marks order PAID on `payment_intent.succeeded`. Gracefully returns 503 when `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` are not set.
- [x] **Stripe package** — `stripe@^16` added to backend `package.json`; `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` added as optional fields in `env.ts`.
- [ ] **Real Postgres migrations** for production (run `prisma migrate deploy` against live DB).
- [ ] **Wire real Stripe PaymentIntent** — add `stripe.paymentIntents.create` in checkout, store `pi.id` as `paymentRef`, return `clientSecret` to frontend.

### Frontend
- [x] **CartContext wired to backend** — optimistic local state + background API sync; merge triggered on login.
- [x] **Age gate enforcement** — server-side cookie check in `AgeGateWrapper.tsx`; NSFW content never reaches client without consent.
- [x] **Cart drawer** — `CartDrawer.tsx` Framer Motion slide-over with qty stepper, subtotal, Checkout CTA; triggered from Header cart icon.
- [x] **Account page** — `app/account/page.tsx` auth-guarded order history list.
- [x] **Order detail page** — `app/order/[id]/page.tsx` with status badge, line items, shipping address.
- [x] **Checkout page** — `app/checkout/page.tsx` 3-step form (Zod shipping validation → order summary → payment placeholder).
- [ ] **Hero video asset** — replace placeholder loop with real brand video.
- [ ] **Search** — typed query → `/v1/storefront/products?q=...`.
- [ ] **Product image swap** — real product photos in seed.ts.
- [ ] **Magnetic buttons + tilt-on-hover** on niche cards and large CTAs.

### Multi-niche
- [ ] **Cross-frontend SSO** — shared parent-domain cookies once both niches are on subdomains.
- [ ] **Spin up dedicated NSFW frontend** at its own subdomain/domain.

---

## Soon

- [ ] **Admin terminal** (separate Next.js app once we monorepo).
- [ ] **Search** — Meilisearch → Elastic.
- [ ] **Email transactionals** — welcome, order confirmation, shipped.
- [ ] **Image upload pipeline** — direct-to-R2 presigned URLs.

---

## Later

- [ ] **Cross-frontend SSO option 2** (central auth subdomain / OIDC-lite) for custom domains.
- [ ] **Stripe Connect** for per-niche payouts.
- [ ] **Behavioral analytics** → ClickHouse or PostHog.
- [ ] **Multi-region deployment**.
- [ ] **SOC 2 readiness**.
- [ ] **AI helpers** — product description drafts, alt-text. Claude Haiku in a queue worker.

---

## Done

- [x] V2 → V3 Phase 1: Documentation scaffolding (bi-niche context)
- [x] V2 → V3 Phase 2: Backend replicated from V2 (zero modifications)
- [x] V2 → V3 Phase 3: V3 dark frontend built and connected to backend
