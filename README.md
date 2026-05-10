# Puku Prints V3

**Puku Prints V3** is a premium bi-niche print platform — curated across two exclusive product niches: **Premium Art Prints** and **NSFW / Adult Art Prints** — crafted in Mumbai and shipped worldwide. This repository is the full technical platform: a centralized master backend connected to a high-performance dark-theme storefront, built to serve both niches from a single infrastructure.

The platform is architected as a **bi-niche SaaS** — one backend, two storefronts. Each storefront is independently themeable, domain-mapped, and manageable from a single admin terminal, while sharing a common product catalog, checkout engine, user identity system, and analytics pipeline.

---

## What's inside

```
.
├── CLAUDE.md             # Operating contract for AI agents (principles, rules)
├── README.md             # This file
├── docker-compose.yml    # Postgres + Redis for local dev
├── .env.example          # Environment variable reference
├── docs/                 # All long-form documentation
│   ├── architecture.md
│   ├── endpoints.md
│   ├── navigation_guide.md
│   └── todo.md
├── images/               # Repo-level images
├── backend/              # Fastify + Prisma + PostgreSQL + Redis (TypeScript) — replicated from V2
├── frontend/             # Next.js 14 V3 storefront (dark bi-niche theme)
├── start.command         # One-click launcher (macOS)
└── stop.command          # One-click shutdown (macOS)
```

### Backend
Node.js (Fastify) REST API with PostgreSQL and Redis. Multi-tenant from day one — every record is scoped to `tenant_id`, with full middleware-level tenant resolution via subdomain or header. JWT authentication (Argon2id, rotating refresh tokens), RBAC roles, Zod validation, rate limiting, structured error handling, health probes. **Backend is an identical replication of V2 — zero logic changes.**

### Frontend (V3)
Next.js 14 App Router storefront with Tailwind CSS and Framer Motion. Premium dark/grey-black aesthetic with gold-dust accents throughout — no light or beige sections. Features a fullscreen background video hero (autoPlay, muted, looped). UI is structured around the two product niches, with a layout inspired by the Arpeggio Framer reference.

---

## Prerequisites

1. **Node.js LTS** — any version 20 or newer
2. **Docker Desktop** — install and open once to finish setup

## One-click launch (macOS)

Double-click `start.command` in Finder. It will:

1. Check Node + Docker
2. Start Postgres + Redis containers
3. Install backend & frontend dependencies (first run only)
4. Create the database schema and seed demo products
5. Start the backend (`http://localhost:4000`) and storefront (`http://localhost:3000`)
6. Open the storefront in your browser

Double-click `stop.command` when done.

## Quick start (manual)

```bash
docker compose up -d

cd backend
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev          # http://localhost:4000

# in another terminal
cd frontend
npm install
npm run dev          # http://localhost:3000
```

## Default seeded credentials

| Role  | Email              | Password    |
|-------|--------------------|-------------|
| Admin | admin@puku.test    | Admin12345! |

## Useful commands

```bash
# backend
npm --prefix backend run db:studio
npm --prefix backend run db:reset
npm --prefix backend test
npm --prefix backend run typecheck

# frontend
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

## API quick reference

```
GET   /health
GET   /health/ready

# Storefront — requires X-Tenant-Slug header (e.g. "puku-nsfw")
GET   /v1/storefront/tenant
GET   /v1/storefront/categories
GET   /v1/storefront/products?category=&q=&limit=&cursor=
GET   /v1/storefront/products/:slug

# Auth — also requires X-Tenant-Slug
POST  /v1/auth/register   { email, password, name? }
POST  /v1/auth/login      { email, password }
POST  /v1/auth/refresh    { refreshToken }
POST  /v1/auth/logout     { refreshToken }

# Admin — requires Authorization: Bearer <jwt> with ADMIN/SUPERADMIN role
GET   /v1/admin/me
GET   /v1/admin/tenants
POST  /v1/admin/tenants
GET   /v1/admin/tenants/:id/products
POST  /v1/admin/tenants/:id/products
```

## Reading order

1. `CLAUDE.md` — operating contract and constraints
2. `docs/architecture.md` — why each choice
3. `backend/prisma/schema.prisma` — data model
4. `backend/src/index.ts` — server entry
5. `frontend/src/app/page.tsx` — landing page (bi-niche hero)
6. `frontend/src/app/shop/page.tsx` — product grid
# puku_sfw
