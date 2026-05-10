import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { resolveTenant } from "../middleware/tenant.js";
import { notFound } from "../lib/errors.js";

const ListQuery = z.object({
  category: z.string().optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(60).default(24),
  q: z.string().trim().min(1).max(80).optional(),
});

export default async function storefrontRoutes(app: FastifyInstance) {
  app.addHook("preHandler", async (req) => {
    // every storefront route is tenant-scoped
    if (req.url.startsWith("/v1/storefront")) await resolveTenant(req);
  });

  app.get("/v1/storefront/tenant", async (req) => {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.tenantId! },
      select: { slug: true, name: true, theme: true, domain: true },
    });
    if (!tenant) throw notFound();
    return tenant;
  });

  app.get("/v1/storefront/categories", async (req) => {
    const rows = await prisma.category.findMany({
      where: { tenantId: req.tenantId! },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        description: true,
        coverImage: true,
        accent: true,
        siteUrl: true,
        parentId: true,
        sortOrder: true,
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
    });
    // flatten _count into productCount for friendlier client shape
    const items = rows.map(({ _count, ...r }) => ({ ...r, productCount: _count.products }));
    return { items };
  });

  app.get("/v1/storefront/categories/:slug", async (req) => {
    const params = z.object({ slug: z.string().min(1).max(160) }).parse(req.params);
    const cat = await prisma.category.findFirst({
      where: { tenantId: req.tenantId!, slug: params.slug },
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        description: true,
        coverImage: true,
        accent: true,
        siteUrl: true,
      },
    });
    if (!cat) throw notFound("Category not found");
    return cat;
  });

  app.get("/v1/storefront/products", async (req) => {
    const q = ListQuery.parse(req.query);

    const where = {
      tenantId: req.tenantId!,
      status: "ACTIVE" as const,
      ...(q.category ? { category: { slug: q.category } } : {}),
      ...(q.q
        ? {
            OR: [
              { name: { contains: q.q, mode: "insensitive" as const } },
              { description: { contains: q.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const items = await prisma.product.findMany({
      where,
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        priceCents: true,
        compareAtCents: true,
        currency: true,
        images: true,
        inventory: true,
        category: { select: { slug: true, name: true } },
      },
    });

    let nextCursor: string | null = null;
    if (items.length > q.limit) {
      const last = items.pop()!;
      nextCursor = last.id;
    }

    return { items, nextCursor };
  });

  app.get("/v1/storefront/products/:slug", async (req) => {
    const params = z.object({ slug: z.string().min(1).max(160) }).parse(req.params);
    const product = await prisma.product.findFirst({
      where: { tenantId: req.tenantId!, slug: params.slug, status: "ACTIVE" },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        priceCents: true,
        compareAtCents: true,
        currency: true,
        images: true,
        inventory: true,
        attributes: true,
        category: { select: { slug: true, name: true } },
      },
    });
    if (!product) throw notFound("Product not found");
    return product;
  });
}
