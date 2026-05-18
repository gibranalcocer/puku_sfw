# CLAUDE.md — Puku Prints V4 testing (Bi-Niche NSFW Platform)

> **Read this first.** It's the contract for any agent working on this repo.

## 1. What this project is
Puku Prints V3 is a **bi-niche SaaS platform**: one centralized backend powering two independent, dedicated storefronts. The platform is laser-focused on exactly two product niches — **Premium Art Prints** and **NSFW / Adult Art Prints** — each with its own distinct frontend theme, domain, and editorial voice, all sharing the same backend infrastructure.

See `docs/architecture.md` for the full system design, tech choices, and scaling plan.

## 2. Core design principles (non-negotiable)

### 2.1 Multi-tenant data isolation
- **Every** tenant-scoped database record must carry `tenant_id`. No queries without a tenant filter.
- Storefront routes resolve tenant via `X-Tenant-Slug` header or hostname mapping (`backend/src/middleware/tenant.ts`).
- Admin routes (`/v1/admin/*`) require a JWT bearer with `ADMIN` or `SUPERADMIN` role; tenant scope is in the membership record, not the URL.

### 2.2 Two frontends, one backend, one identity
- The bi-niche architecture means exactly two active frontends. Adding a third frontend requires **zero** backend changes — just a new origin in `CORS_ORIGINS` and a `Tenant` row.
- A user who signs up on one frontend must not have to re-register on the other (`User` is global; `Membership` is per-tenant).

### 2.3 Niche → independent website (graduation path)
- Each niche/category has an optional `siteUrl`. When set, the homepage card links externally; when null, it links to in-app `/category/:slug`.
- **Never hardcode niche-to-domain mappings in frontend code.** Use `siteUrl` from the API.

## 3. Coding conventions

These apply to both backend and frontend unless a rule is tagged **[BE]** or **[FE]**.

- **Validation [BE]:** Every Fastify route validates body / params / query with Zod.
- **Auth [BE]:** Argon2id for passwords. Short-lived JWT access + DB-backed rotating refresh tokens. Never JWT-only (logout becomes impossible).
- **Schema changes [BE]:** `npx prisma db push` for local dev. Production uses `prisma migrate`. Never author manual migration files for dev iterations.
- **Errors [BE]:** Use `HttpError` types from `backend/src/lib/errors.ts`. Never leak stack traces.
- **Money:** Always integer cents (`BIGINT`/`Int`), never floats. Currency stored alongside the amount.
- **Routing [FE]:** Strictly Next.js 14 App Router. SSR/ISR for SEO-relevant pages, CSR only for interactive surfaces.
- **Styling [FE]:** Tailwind utilities only; design tokens in `frontend/tailwind.config.ts`. No CSS-in-JS libraries. No inline hex values — use token classes or CSS vars.
- **Motion [FE]:** Framer Motion / IntersectionObserver. No new animation libs without a note in `docs/architecture.md`.
- **Images [FE]:** `src` is an opaque URL (works with R2 / S3 / Cloudinary). Use Next.js `<Image>` with `priority` on above-fold cards to eliminate LCP delay.
- **Video [FE]:** Hero background video uses `<video autoPlay muted loop playsInline>` with a poster fallback. Video source is configurable via env var `NEXT_PUBLIC_HERO_VIDEO_URL`.

### Debug logging (required convention)
Every meaningful action — clicks, API calls, endpoint hits, state transitions — must emit a debug log gated on an env var:

**Backend** (`backend/src/lib/logger.ts`):
```typescript
debugLog("scope", "event", { key: value });  // only fires when DEBUG_MODE=true
```

**Frontend** (`frontend/src/lib/logger.ts`):
```typescript
logger.debug("scope", "event", { key: value });  // only fires when NEXT_PUBLIC_DEBUG_MODE=true
```

Env vars: `DEBUG_MODE=false` (backend) / `NEXT_PUBLIC_DEBUG_MODE=false` (frontend). Both default off. Set to `true` to surface the full action trace in the terminal / browser console.

**Rule:** every new handler, component interaction, or API call must include at least one `debugLog` / `logger.debug` call.

## 4. Documentation discipline (must-do for every change)

| If you… | Update… |
|---|---|
| Add or modify an API endpoint | `docs/endpoints.md` (the canonical endpoint list) |
| Add a new module / change repo structure | `docs/navigation_guide.md` |
| Change architecture, tech stack, or a core pattern | `docs/architecture.md` (abstract only — intent, not code) |
| Plan or finish a multi-step initiative | `docs/todo.md` |
| Change a non-negotiable principle | `CLAUDE.md` (this file) |

## 5. Where to look for context

- `docs/architecture.md` — system overview, tech choices, scaling plan
- `docs/navigation_guide.md` — repo map (where every file lives & why)
- `docs/endpoints.md` — every API endpoint
- `docs/todo.md` — pending work, future plans
- `backend/prisma/schema.prisma` — the data model (do not guess; read it)
- `backend/src/middleware/tenant.ts` — how tenancy is enforced
- `frontend/src/lib/sites.ts` — how niches resolve to in-app routes or external sites

## 6. Anti-patterns to refuse
- Per-tenant Postgres schema or per-tenant database (we use shared schema with `tenant_id`).
- Frontend code that hardcodes a tenant slug or niche domain.
- JWT-only auth without refresh-token rotation.
- Floats for money.
- Mutable global state in API request handlers.
- Trusting client redirects for payment success.
- Any meaningful action without a `debugLog` / `logger.debug` call.
- Light/white sections or beige tones in the frontend — the V3 aesthetic is dark throughout.
