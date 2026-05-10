import type { FastifyRequest } from "fastify";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import { badRequest, notFound } from "../lib/errors.js";

const TENANT_CACHE_TTL_SECONDS = 60;

/**
 * Resolves the tenant for a storefront request.
 * Lookup order: X-Tenant-Slug header → request hostname → fail.
 * Caches resolved tenant in Redis for 60s.
 */
export async function resolveTenant(req: FastifyRequest) {
  const headerSlug = (req.headers["x-tenant-slug"] as string | undefined)?.trim();
  const host = req.hostname?.split(":")[0]?.trim();

  let slugOrDomain: string | undefined;
  let lookupBy: "slug" | "domain";

  if (headerSlug) {
    slugOrDomain = headerSlug;
    lookupBy = "slug";
  } else if (host && host !== "localhost") {
    slugOrDomain = host;
    lookupBy = "domain";
  } else {
    throw badRequest("Tenant could not be resolved. Provide X-Tenant-Slug header or a known domain.");
  }

  const cacheKey = `tenant:${lookupBy}:${slugOrDomain}`;

  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as { id: string; slug: string };
      req.tenantId = parsed.id;
      req.tenantSlug = parsed.slug;
      return;
    }
  } catch {
    // redis miss is non-fatal — fall through to DB
  }

  const tenant = await prisma.tenant.findFirst({
    where: lookupBy === "slug" ? { slug: slugOrDomain } : { domain: slugOrDomain },
    select: { id: true, slug: true, status: true },
  });

  if (!tenant) throw notFound(`Unknown tenant: ${slugOrDomain}`);
  if (tenant.status !== "ACTIVE") throw notFound(`Tenant is not active`);

  req.tenantId = tenant.id;
  req.tenantSlug = tenant.slug;

  try {
    await redis.set(
      cacheKey,
      JSON.stringify({ id: tenant.id, slug: tenant.slug }),
      "EX",
      TENANT_CACHE_TTL_SECONDS,
    );
  } catch {
    // ignore redis write failures
  }
}
