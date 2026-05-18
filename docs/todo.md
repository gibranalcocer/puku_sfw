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
- [ ] **Cart endpoints** — `POST /v1/storefront/cart`, `PUT /v1/storefront/cart/items/:productId`, `DELETE /v1/storefront/cart/items/:productId`. (lowest priority — cart lives in localStorage; skip if pressed for time)
- [x] **Checkout endpoint** — `POST /v1/storefront/checkout` creates a Stripe PaymentIntent + Order, returns `{ orderId, clientSecret }`.
- [x] **Order history endpoint** — `GET /v1/storefront/orders/me` returns all orders for the authenticated user.
- [x] **Stripe webhook** — `POST /v1/webhooks/stripe` — handles `payment_intent.succeeded`: sets order PAID, decrements inventory, writes AuditLog (transactional, idempotent).
- [ ] **Audit log writes** for every admin mutation (admin.ts currently writes zero AuditLog rows).
- [ ] **Real Postgres migrations** for production.

### Frontend
- [x] **Cart page** — real CartContent with qty stepper, remove, subtotal, "Proceed to checkout" CTA.
- [x] **Checkout page** — shipping form → POST /v1/storefront/checkout → Stripe Elements payment form → success redirect.
- [x] **Order confirmation page** — `/orders/[id]/confirmed` post-payment landing.
- [x] **Account page** — authenticated order history via GET /v1/storefront/orders/me.
- [x] **Age gate enforcement** — AgeGateWrapper rendered on NSFW category routes.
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
- [x] A3: `POST /v1/storefront/checkout` — Stripe PaymentIntent + PENDING Order creation
- [x] A4: `POST /v1/webhooks/stripe` — payment_intent.succeeded → PAID + inventory decrement + AuditLog
- [x] A7 (backend): `GET /v1/storefront/orders/me` — authenticated order history
- [x] A2: Cart page — real CartContent with qty stepper, remove, proceed to checkout
- [x] A5: Checkout page — Stripe Elements two-step (shipping → payment)
- [x] A6: Order confirmation page `/orders/[id]/confirmed`
- [x] A7 (frontend): Account page with authenticated order history
- [x] A8: Age gate wired into NSFW category page
