# Navigation Guide — Puku Prints V3

> **Purpose:** a map of where every file lives and *why*. When the structure changes, update this file.

---

## Top level

```
.
├── README.md             ← User-facing quick-start, prerequisites, commands
├── CLAUDE.md             ← Operating contract for AI agents (principles, rules)
├── docker-compose.yml    ← Postgres + Redis for local dev
├── start.command         ← macOS one-click launcher
├── stop.command          ← macOS one-click shutdown
├── .env.example          ← Reference env vars; copy to .env at backend/frontend
├── docs/                 ← All long-form docs
│   ├── architecture.md   ← System design (bi-niche model, dark theme system)
│   ├── navigation_guide.md ← This file
│   ├── endpoints.md      ← Canonical list of all HTTP endpoints (identical to V2)
│   └── todo.md           ← Pending work, future plans
├── images/               ← Repo-level images (README hero, etc.)
├── backend/              ← Master API — replicated from V2 (Fastify + Prisma + PostgreSQL + Redis)
├── frontend/             ← V3 storefront (Next.js 14, dark bi-niche theme, background video)
└── admin/                ← Staff admin panel (Next.js 14, dark theme, port 3002)
```

---

## Backend (`backend/`)

**Extended from V2.** Core auth + catalog replicated verbatim; cart, orders, checkout, and webhook routes added in V3.

```
backend/
├── package.json
├── tsconfig.json
├── prisma/
│   ├── schema.prisma     ← Source of truth for the data model
│   └── seed.ts           ← Idempotent seed: tenant + categories + products + admin
└── src/
    ├── index.ts          ← Fastify entry point, plugin/route wiring, error handler
    ├── config/
    │   └── env.ts        ← Zod-validated env loader; fails fast on bad config
    ├── lib/
    │   ├── prisma.ts     ← Singleton PrismaClient
    │   ├── redis.ts      ← Singleton Redis client
    │   ├── tokens.ts     ← JWT signing/verification + refresh-token helpers
    │   └── errors.ts     ← Structured HttpError class + factory helpers
    ├── middleware/
    │   ├── auth.ts       ← `requireAuth`, `requireRole` for protected routes
    │   └── tenant.ts     ← `resolveTenant` — header/host → tenantId, cached in Redis
    └── modules/          ← One file per feature area; each registers its own routes
        ├── health.ts     ← `/health`, `/health/ready` (DB + Redis probes)
        ├── auth.ts       ← `/v1/auth/{register,login,refresh,logout,send-code,verify-code}`
        ├── storefront.ts ← `/v1/storefront/{tenant,categories,products,checkout,orders/me}`
        ├── admin.ts      ← `/v1/admin/{tenants,me,...}` (RBAC-gated)
        └── webhooks.ts   ← `/v1/webhooks/stripe` — raw-body Stripe event handler
```

---

## Frontend (`frontend/`)

**New V3 build.** Dark, bi-niche, background video hero. Structure mirrors V2 conventions.

```
frontend/
├── package.json
├── tsconfig.json
├── next.config.js
├── postcss.config.js
├── tailwind.config.ts    ← V3 design tokens (night/charcoal/gold palette, Cormorant + Inter)
└── src/
    ├── app/              ← Next.js 14 App Router routes
    │   ├── layout.tsx    ← Root layout: fonts, header, footer, cursor, grain
    │   ├── globals.css   ← Tailwind base + custom utilities (cursor, reveal, video overlay)
    │   ├── page.tsx      ← V3 homepage (fullscreen video hero + dual niche cards)
    │   ├── not-found.tsx
    │   ├── about/        ← Studio story
    │   ├── contact/      ← Contact info
    │   ├── cart/             ← Cart page (CartContent.tsx client component; qty stepper, remove, subtotal)
    │   ├── checkout/         ← Two-step checkout: shipping form → Stripe Elements (CheckoutContent.tsx)
    │   ├── orders/[id]/confirmed/ ← Post-payment confirmation page
    │   ├── account/          ← Authenticated account + order history (AccountContent.tsx)
    │   ├── category/[slug]/  ← Niche/category detail (in-app fallback); AgeGateWrapper on NSFW slugs
    │   └── product/[slug]/   ← Product detail
    ├── components/       ← Reusable UI
    │   ├── Header.tsx        ← Dark floating pill nav; auto-hide on scroll; opens CartDrawer on cart icon
    │   ├── CartDrawer.tsx    ← Framer Motion right-side slide-over; qty stepper; Checkout CTA
    │   ├── Footer.tsx        ← Dark multi-col footer (gold accents)
    │   ├── VideoHero.tsx     ← Fullscreen background video hero (autoPlay, muted, loop, playsInline)
    │   ├── NicheGrid.tsx     ← Two-niche bento layout (Premium Prints + NSFW)
    │   ├── NicheCard.tsx     ← Individual niche card (full-bleed image, gold hover)
    │   ├── ProductCard.tsx   ← Individual product card (dark theme)
    │   ├── Marquee.tsx       ← Dark scrolling niche/product band
    │   ├── CTABanner.tsx     ← Custom order CTA (dark gold)
    │   ├── AgeGate.tsx       ← NSFW age-verification modal (cookie-based, client-side)
    │   ├── AuthModal.tsx     ← OTP sign-in / sign-up sheet
    │   ├── Cursor.tsx        ← Custom gold dot+ring cursor (auto-disabled on touch)
    │   ├── Reveal.tsx        ← IntersectionObserver fade-up wrapper
    │   ├── ScrollCanvas.tsx  ← Root 3D scroll context; mounts DepthAtmosphere overlays
    │   ├── ScrollSection.tsx ← Per-section CSS-3D depth wrapper (approach / recede modes)
    │   ├── TiltCard.tsx      ← Mouse-tracking 3D tilt wrapper for product cards
    │   └── DepthAtmosphere.tsx ← Fixed vignette + perspective floor grid (scroll velocity-driven)
    ├── context/
    │   ├── AuthContext.tsx   ← Auth state (user, login, logout). Silent refresh on load.
    │   └── CartContext.tsx   ← Cart state (placeholder for cart endpoints)
    └── lib/
        ├── api.ts        ← Typed fetch wrappers; injects X-Tenant-Slug
        ├── sites.ts      ← Bi-niche routing config (nicheHref, isExternalSite)
        └── logger.ts     ← Debug logger gated on NEXT_PUBLIC_DEBUG_MODE
```

---

---

## Admin (`admin/`)

**Staff-only panel.** Dark theme, JWT auth via localStorage, consumes backend admin API. Runs on port 3002.

```
admin/
├── .env.example          ← NEXT_PUBLIC_API_URL, NEXT_PUBLIC_DEBUG_MODE
├── package.json          ← Same deps as frontend; adds zod; port 3002
├── tsconfig.json
├── next.config.js
├── postcss.config.js
├── tailwind.config.ts    ← Same design tokens as frontend (night/charcoal/gold palette)
└── src/
    ├── app/              ← Next.js 14 App Router
    │   ├── layout.tsx    ← Root layout: Inter font, AdminAuthProvider
    │   ├── globals.css   ← Dark base styles
    │   ├── login/
    │   │   └── page.tsx  ← Email+password login; stores JWT in localStorage
    │   └── (protected)/  ← Route group; all routes guarded by AdminShell
    │       ├── layout.tsx        ← Wraps children with AdminShell
    │       ├── dashboard/page.tsx ← Stat cards + recent orders table
    │       ├── products/page.tsx  ← Product table + slide-over add form (Zod validation)
    │       ├── orders/page.tsx    ← Orders table + status filter tabs + detail slide-over
    │       ├── customers/page.tsx ← Customers table + client-side search
    │       └── audit/page.tsx     ← Read-only audit log table
    ├── components/
    │   ├── AdminShell.tsx    ← Auth guard: redirect/spinner/render Sidebar+children
    │   ├── Sidebar.tsx       ← Dark collapsible nav; gold left-border on active item
    │   ├── SlideOver.tsx     ← Right-side panel (Framer Motion, Escape to close)
    │   ├── StatCard.tsx      ← Dashboard metric card
    │   └── StatusBadge.tsx   ← Colour-coded order/product status pill
    ├── context/
    │   └── AdminAuthContext.tsx ← user, tenantId, isLoading, logout(); validates /v1/admin/me on mount
    └── lib/
        ├── api.ts     ← Typed fetch wrapper; injects Authorization + X-Tenant-Slug; 401 → /login
        ├── auth.ts    ← getToken(), setTokens(), clearTokens(), isLoggedIn()
        ├── format.ts  ← formatMoney(), formatDate(), statusColor(), slugify()
        └── logger.ts  ← Debug logger gated on NEXT_PUBLIC_DEBUG_MODE
```

---

## How to add things

| Task | Where to start |
|---|---|
| Add a new API endpoint | New handler in `backend/src/modules/<area>.ts`; register in `src/index.ts` if new module; **update `docs/endpoints.md`** |
| Add a new database field | Edit `backend/prisma/schema.prisma`; run `npx prisma db push` (dev); update seed |
| Add a new frontend page | New folder under `frontend/src/app/`; consume backend via `lib/api.ts` |
| Change the hero video | Update `NEXT_PUBLIC_HERO_VIDEO_URL` env var; swap poster image in `VideoHero.tsx` |
| Graduate a niche to its own site | Set `Category.siteUrl` on the master tenant; deploy a new Next.js frontend at that URL |
| Change a core principle | Update `CLAUDE.md` + `docs/architecture.md` in the same change |
