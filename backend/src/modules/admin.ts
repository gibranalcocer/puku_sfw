import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { badRequest, notFound } from "../lib/errors.js";
import { debugLog } from "../lib/logger.js";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const CreateTenant = z.object({
  slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/),
  name: z.string().min(1).max(120),
  domain: z.string().max(253).optional(),
  theme: z.record(z.any()).optional(),
});

const CreateProduct = z.object({
  slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,80}[a-z0-9])?$/),
  name: z.string().min(1).max(200),
  description: z.string().max(20_000).default(""),
  priceCents: z.number().int().nonnegative().max(1_000_000_00),
  compareAtCents: z.number().int().nonnegative().max(1_000_000_00).nullable().optional(),
  currency: z.string().length(3).default("INR"),
  images: z.array(z.object({ url: z.string().url(), alt: z.string().optional() })).default([]),
  inventory: z.number().int().nonnegative().default(0),
  categoryId: z.string().uuid().nullable().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("ACTIVE"),
});

const TenantIdParam = z.object({ id: z.string().uuid() });

const AdminOrdersQuery = z.object({
  tenantId: z.string().uuid().optional(),
  status: z.enum(["PENDING", "PAID", "FULFILLED", "CANCELLED", "REFUNDED"]).optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const AdminCustomersQuery = z.object({
  tenantId: z.string().uuid().optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const AdminAuditQuery = z.object({
  tenantId: z.string().uuid().optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

// ─── Audit helper ─────────────────────────────────────────────────────────────

async function writeAudit(opts: {
  tenantId?: string | null;
  actorId: string;
  action: string;
  target: string;
  diff?: Record<string, unknown>;
  ip?: string | null;
}) {
  await prisma.auditLog.create({
    data: {
      tenantId: opts.tenantId ?? null,
      actorId: opts.actorId,
      action: opts.action,
      target: opts.target,
      diff: opts.diff ?? {},
      ip: opts.ip ?? null,
    },
  });
  debugLog("audit", opts.action, { target: opts.target, actor: opts.actorId });
}

// ─── Route plugin ─────────────────────────────────────────────────────────────

export default async function adminRoutes(app: FastifyInstance) {
  app.addHook("preHandler", async (req) => {
    if (!req.url.startsWith("/v1/admin")) return;
    requireAuth(req);
    requireRole("SUPERADMIN", "ADMIN")(req);
  });

  // ── Me ───────────────────────────────────────────────────────────────────────

  app.get("/v1/admin/me", async (req) => {
    debugLog("admin", "get-me", { userId: req.auth?.sub });
    if (!req.auth) throw notFound();
    const user = await prisma.user.findUnique({
      where: { id: req.auth.sub },
      select: {
        id: true, email: true, name: true,
        memberships: {
          select: { role: true, tenant: { select: { id: true, slug: true, name: true } } },
        },
      },
    });
    if (!user) throw notFound();
    return user;
  });

  // ── Tenants ──────────────────────────────────────────────────────────────────

  app.get("/v1/admin/tenants", async (req) => {
    debugLog("admin", "list-tenants", { actor: req.auth?.sub });
    const items = await prisma.tenant.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, slug: true, name: true, domain: true, status: true, plan: true, createdAt: true },
    });
    return { items };
  });

  app.post("/v1/admin/tenants", async (req, reply) => {
    const body = CreateTenant.parse(req.body);
    debugLog("admin", "create-tenant", { slug: body.slug, actor: req.auth?.sub });

    const slugTaken = await prisma.tenant.findUnique({ where: { slug: body.slug } });
    if (slugTaken) throw badRequest("Slug already in use");
    if (body.domain) {
      const domainTaken = await prisma.tenant.findUnique({ where: { domain: body.domain } });
      if (domainTaken) throw badRequest("Domain already in use");
    }

    const tenant = await prisma.tenant.create({
      data: { slug: body.slug, name: body.name, domain: body.domain, theme: body.theme ?? {} },
    });

    await writeAudit({
      tenantId: null,
      actorId: req.auth!.sub,
      action: "tenant.create",
      target: `tenants/${tenant.id}`,
      diff: { slug: body.slug, name: body.name, domain: body.domain ?? null },
      ip: req.ip,
    });

    return reply.code(201).send(tenant);
  });

  // ── Products (per-tenant) ────────────────────────────────────────────────────

  app.get("/v1/admin/tenants/:id/products", async (req) => {
    const { id } = TenantIdParam.parse(req.params);
    debugLog("admin", "list-products", { tenantId: id, actor: req.auth?.sub });
    const tenant = await prisma.tenant.findUnique({ where: { id }, select: { id: true } });
    if (!tenant) throw notFound("Tenant not found");
    const items = await prisma.product.findMany({
      where: { tenantId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, slug: true, name: true, priceCents: true, compareAtCents: true,
        currency: true, status: true, inventory: true, createdAt: true,
      },
    });
    return { items };
  });

  app.post("/v1/admin/tenants/:id/products", async (req, reply) => {
    const { id } = TenantIdParam.parse(req.params);
    const body = CreateProduct.parse(req.body);
    debugLog("admin", "create-product", { tenantId: id, slug: body.slug, actor: req.auth?.sub });

    const tenant = await prisma.tenant.findUnique({ where: { id }, select: { id: true } });
    if (!tenant) throw notFound("Tenant not found");

    const dup = await prisma.product.findUnique({
      where: { tenantId_slug: { tenantId: id, slug: body.slug } },
    });
    if (dup) throw badRequest("Slug already used in this tenant");

    const product = await prisma.product.create({
      data: {
        tenantId: id, slug: body.slug, name: body.name, description: body.description,
        priceCents: body.priceCents, compareAtCents: body.compareAtCents ?? null,
        currency: body.currency, images: body.images, inventory: body.inventory,
        categoryId: body.categoryId ?? null, status: body.status,
      },
    });

    await writeAudit({
      tenantId: id,
      actorId: req.auth!.sub,
      action: "product.create",
      target: `products/${product.id}`,
      diff: { slug: body.slug, name: body.name, priceCents: body.priceCents, status: body.status },
      ip: req.ip,
    });

    return reply.code(201).send(product);
  });

  // ── Orders ───────────────────────────────────────────────────────────────────

  /**
   * GET /v1/admin/orders — list orders for a tenant (cursor-paginated, descending).
   * tenantId from JWT's `tid` claim; override with `?tenantId=` for SUPERADMIN.
   */
  app.get("/v1/admin/orders", async (req) => {
    const q = AdminOrdersQuery.parse(req.query);
    const tenantId = q.tenantId ?? req.auth!.tid;
    if (!tenantId) throw badRequest("tenantId is required — pass ?tenantId= or use a tenant-scoped token");
    debugLog("admin", "list-orders", { tenantId, status: q.status, actor: req.auth?.sub });

    const items = await prisma.order.findMany({
      where: {
        tenantId,
        ...(q.status ? { status: q.status } : {}),
      },
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, status: true, subtotalCents: true, totalCents: true, currency: true,
        paymentRef: true, createdAt: true, updatedAt: true,
        user: { select: { id: true, email: true, name: true } },
        items: {
          select: {
            id: true, qty: true, unitPriceCents: true,
            product: { select: { name: true, slug: true } },
          },
        },
      },
    });

    let nextCursor: string | null = null;
    if (items.length > q.limit) {
      const last = items.pop()!;
      nextCursor = last.id;
    }

    return { items, nextCursor };
  });

  // ── Customers ────────────────────────────────────────────────────────────────

  /**
   * GET /v1/admin/customers — list CUSTOMER-role memberships for a tenant,
   * with user details (cursor-paginated).
   */
  app.get("/v1/admin/customers", async (req) => {
    const q = AdminCustomersQuery.parse(req.query);
    const tenantId = q.tenantId ?? req.auth!.tid;
    if (!tenantId) throw badRequest("tenantId is required — pass ?tenantId= or use a tenant-scoped token");
    debugLog("admin", "list-customers", { tenantId, actor: req.auth?.sub });

    const memberships = await prisma.membership.findMany({
      where: { tenantId, role: "CUSTOMER" },
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, role: true, createdAt: true,
        user: { select: { id: true, email: true, phone: true, name: true, status: true, createdAt: true } },
      },
    });

    let nextCursor: string | null = null;
    if (memberships.length > q.limit) {
      const last = memberships.pop()!;
      nextCursor = last.id;
    }

    return { items: memberships, nextCursor };
  });

  // ── Audit log ────────────────────────────────────────────────────────────────

  /**
   * GET /v1/admin/audit — append-only audit log for a tenant (cursor-paginated).
   */
  app.get("/v1/admin/audit", async (req) => {
    const q = AdminAuditQuery.parse(req.query);
    const tenantId = q.tenantId ?? req.auth!.tid;
    // Allow SUPERADMIN to fetch cross-tenant when tenantId is omitted (tenantId: null matches)
    debugLog("admin", "list-audit", { tenantId, actor: req.auth?.sub });

    const items = await prisma.auditLog.findMany({
      where: { ...(tenantId ? { tenantId } : {}) },
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, tenantId: true, actorId: true, action: true,
        target: true, diff: true, ip: true, createdAt: true,
      },
    });

    let nextCursor: string | null = null;
    if (items.length > q.limit) {
      const last = items.pop()!;
      nextCursor = last.id;
    }

    return { items, nextCursor };
  });
}
