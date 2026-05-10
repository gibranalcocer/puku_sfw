# Architecture — Puku Prints V3

> **Purpose of this document:** capture *what* we are building, *which frameworks* we use, and *why*. Implementation details (route handlers, query bodies, line-level logic) live in code, not here.

---

## 1. Product shape

Puku Prints V3 is a **bi-niche SaaS commerce platform**:

- One **master backend** (single deployment, shared database) serves two **dedicated storefronts** — one per niche.
- Each storefront ("frontend") is a separate Next.js app, possibly on its own domain, always talking to the same backend.
- **Niche 1: Premium Art Prints** — fine-art quality poster and canvas prints; the "safe for work" flagship.
- **Niche 2: NSFW / Adult Art Prints** — age-gated mature content; same print quality, distinct editorial voice and UI theme.
- **User identity is shared across both frontends** — accounts, carts, and order history follow the user, not the site.

### Roles in the system
- **V3 storefront** — the unified dark-theme homepage that presents both niches as distinct worlds. This serves as the gateway.
- **Niche-specific storefronts** — each niche can graduate to its own domain (same backend) when traffic justifies.
- **Admin terminal** — staff-facing UI for tenant, catalog, order, and analytics management (not yet built; same backend).
- **Backend** — Fastify API + Postgres + Redis. **Identical to V2 — zero logic changes.** Stateless application, stateful data tier.

---

## 2. Tech stack & rationale

| Layer | Choice | Why |
|---|---|---|
| Backend runtime | Fastify on Node.js (TypeScript) | High throughput vs. Express; first-class plugin system; native schema-aware logging |
| Validation | Zod | Single schema source for runtime + static types |
| ORM | Prisma | Type-safe queries, migrations, multi-schema support |
| Database | PostgreSQL 16 | RLS for tenant isolation, JSONB for flexible attributes, partitioning for scale |
| Cache + queue | Redis (+ BullMQ when needed) | One service for hot paths *and* deferred work |
| Frontend framework | Next.js 14 App Router | SSR/ISR/CSR per route; edge-ready; large ecosystem |
| UI styling | Tailwind CSS + design tokens | Velocity, consistency; no runtime CSS-in-JS overhead |
| Motion | Framer Motion + IntersectionObserver + CSS 3D | Scroll reveals; 3D scroll-canvas system (ScrollCanvas / ScrollSection / TiltCard); zero new dependencies |
| Video | HTML5 `<video>` — autoPlay, muted, loop, playsInline | Zero-dependency background video; poster fallback for slow connections |
| Auth | Custom Fastify module (Argon2id + rotating refresh tokens) | Avoids per-MAU pricing; full control over multi-frontend SSO |
| Local infra | Docker Compose | Reproducible Postgres/Redis; matches CI |
| Hosting (target) | Cloudflare CDN/WAF; Fly.io or Render → ECS/EKS at scale | Best price/perf early; clean upgrade path |
| Observability | OpenTelemetry → Grafana; Sentry for errors | Open formats, vendor-agnostic |
| Payments | Stripe primary; Razorpay for India | Mature SDKs; webhooks as source of truth |

---

## 3. Multi-tenant model

**One database, shared schema, `tenant_id` discriminator on every tenant-scoped table.**

Unchanged from V2. Tenant isolation is enforced at three layers:
1. **Application** — middleware resolves the tenant for every request before any handler runs.
2. **Query** — every Prisma call includes `tenantId` in its `where` clause.
3. **Database (production)** — Postgres Row-Level Security policies as defense-in-depth.

---

## 4. Bi-niche frontend architecture

### 4.1 How a frontend identifies itself
A frontend tells the backend who it is via either:
- a request header (`X-Tenant-Slug`), or
- the request hostname (subdomain or custom domain mapped to a tenant).

### 4.2 The two-niche model
The V3 storefront presents exactly two niches as first-class citizens:
- Each niche is a `Category` row with its own `slug`, `coverImage`, and optional `siteUrl`.
- When `siteUrl` is null, the niche card links to the in-app `/category/:slug` page.
- When a niche gets its own dedicated domain, set `siteUrl` — the homepage card auto-updates without a redeploy.

### 4.3 Niche graduation path
1. V3 homepage renders both niches as hero cards.
2. Each Category row carries an optional `siteUrl`.
3. When a niche graduates, set `siteUrl` to its new domain. No frontend redeploy required.

### 4.4 Cross-frontend account sync (SSO)
Identical to V2 architecture §4.3. Three implementation paths (shared parent-domain cookies, central auth subdomain, backend token exchange). Not yet implemented — see `docs/todo.md`.

---

## 5. API shape

Identical to V2:
- **REST + JSON**, versioned in the URL (`/v1/...`).
- **Public storefront routes** — tenant-scoped, cache-friendly, unauthenticated.
- **Authenticated routes** — bearer JWT access tokens backed by rotating refresh tokens.
- **Admin routes** — RBAC + explicit tenant scope.
- **Webhooks** — source of truth for external system state.

The canonical list lives in `docs/endpoints.md`.

---

## 6. Frontend — V3 Dark Theme Design System

The V3 frontend enforces a **premium dark aesthetic throughout** — no light sections, no beige, no white backgrounds.

### Color palette (design tokens in `tailwind.config.ts`)
| Token | Value | Use |
|---|---|---|
| `night` | `#0a0a0b` | Page background |
| `charcoal` | `#111114` | Card / section backgrounds |
| `graphite` | `#1c1c21` | Elevated surfaces |
| `iron` | `#2a2a30` | Borders, dividers |
| `mist` | `#9090a0` | Secondary text |
| `snow` | `#e8e8f0` | Primary text |
| `gold` | `#c9a84c` | Accent — CTAs, highlights |
| `gold-dim` | `#7a6030` | Muted accent |

### Typography
- Display: **Cormorant Garamond** (serif, editorial weight)
- Body: **Inter** (sans-serif, system-friendly)

### Hero section
- Fullscreen background video (`autoPlay muted loop playsInline`).
- Poster image fallback for slow connections.
- Video source configurable via `NEXT_PUBLIC_HERO_VIDEO_URL`.
- Dark scrim overlay (`bg-gradient-to-b from-night/60 to-night/90`).
- Centered headline + dual niche CTAs over the video.

---

## 7. Caching & performance

Identical to V2 §6.

---

## 8. Security posture

Identical to V2 §7. Additional V3 note:
- NSFW content routes must validate age-gate consent cookie before rendering adult product images.
- Age-gate state is stored client-side in a signed cookie; backend does not enforce it (products are not legally restricted in target markets, only by UX convention).

---

## 9. Scaling plan

Identical to V2 §8. V3 starts with two tenants (one per niche) on a single backend instance.

---

## 10. What is intentionally not built yet

- Cross-frontend SSO
- Admin terminal UI
- Age-gate enforcement (cookie-based stub only)
- Behavioral analytics pipeline
- Stripe Connect for multi-niche payouts
- Real product video assets (hero uses a placeholder loop)

Tracked in `docs/todo.md`.
