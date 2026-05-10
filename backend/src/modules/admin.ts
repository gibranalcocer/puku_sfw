import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { badRequest, notFound } from "../lib/errors.js";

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

export default async function adminRoutes(app: FastifyInstance) {
  app.addHook("preHandler", async (req) => {
    if (!req.url.startsWith("/v1/admin")) return;
    requireAuth(req);
    requireRole("SUPERADMIN", "ADMIN")(req);
  });

  app.get("/v1/admin/tenants", async () => {
    const items = await prisma.tenant.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, slug: true, name: true, domain: true, status: true, plan: true, createdAt: true },
    });
    return { items };
  });

  app.post("/v1/admin/tenants", async (req, reply) => {
    const body = CreateTenant.parse(req.body);
    const slugTaken = await prisma.tenant.findUnique({ where: { slug: body.slug } });
    if (slugTaken) throw badRequest("Slug already in use");
    if (body.domain) {
      const domainTaken = await prisma.tenant.findUnique({ where: { domain: body.domain } });
      if (domainTaken) throw badRequest("Domain already in use");
    }
    const tenant = await prisma.tenant.create({
      data: { slug: body.slug, name: body.name, domain: body.domain, theme: body.theme ?? {} },
    });
    return reply.code(201).send(tenant);
  });

  app.get("/v1/admin/tenants/:id/products", async (req) => {
    const { id } = TenantIdParam.parse(req.params);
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
    const tenant = await prisma.tenant.findUnique({ where: { id }, select: { id: true } });
    if (!tenant) throw notFound("Tenant not found");

    const dup = await prisma.product.findUnique({
      where: { tenantId_slug: { tenantId: id, slug: body.slug } },
    });
    if (dup) throw badRequest("Slug already used in this tenant");

    const product = await prisma.product.create({
      data: {
        tenantId: id,
        slug: body.slug,
        name: body.name,
        description: body.description,
        priceCents: body.priceCents,
        compareAtCents: body.compareAtCents ?? null,
        currency: body.currency,
        images: body.images,
        inventory: body.inventory,
        categoryId: body.categoryId ?? null,
        status: body.status,
      },
    });
    return reply.code(201).send(product);
  });

  app.get("/v1/admin/me", async (req) => {
    if (!req.auth) throw notFound();
    const user = await prisma.user.findUnique({
      where: { id: req.auth.sub },
      select: {
        id: true, email: true, name: true,
        memberships: {
          select: {
            role: true,
            tenant: { select: { id: true, slug: true, name: true } },
          },
        },
      },
    });
    if (!user) throw notFound();
    return user;
  });
}
