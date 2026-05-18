import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { resolveTenant } from "../middleware/tenant.js";
import { badRequest, notFound } from "../lib/errors.js";
import { requireAuth } from "../middleware/auth.js";
import { stripe } from "../lib/stripe.js";
import { debugLog } from "../lib/logger.js";

const CheckoutBody = z.object({
  items: z
    .array(z.object({ productId: z.string().uuid(), qty: z.number().int().min(1) }))
    .min(1),
  shipping: z.object({
    name: z.string().min(1).max(120),
    line1: z.string().min(1).max(200),
    line2: z.string().max(200).optional(),
    city: z.string().min(1).max(100),
    state: z.string().min(1).max(100),
    postalCode: z.string().min(1).max(20),
    country: z.string().length(2),
  }),
});

const ListQuery = z.object({
  category: z.string().optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(60).default(24),
  q: z.string().trim().min(1).max(80).optional(),
});

const AddItemBody = z.object({
  productId: z.string().uuid(),
  qty: z.number().int().min(1).max(999),
});

const UpdateQtyBody = z.object({
  qty: z.number().int().min(0).max(999),
});

const CartItemParams = z.object({ productId: z.string().uuid() });

const OrdersMeQuery = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const CheckoutBody = z.object({
  shipping: z.object({
    name: z.string().min(2).max(100),
    addressLine1: z.string().min(5).max(200),
    city: z.string().min(2).max(100),
    state: z.string().min(2).max(100),
    pinCode: z.string().regex(/^\d{6}$/),
    phone: z.string().regex(/^\+?[\d\s\-]{7,15}$/),
  }),
});

const OrderIdParams = z.object({ id: z.string().uuid() });

// ─── Cart helpers ──────────────────────────────────────────────────────────────

const CART_COOKIE = "puku_cart";
const CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Parse bearer token without throwing — for optional-auth routes. */
function tryAuth(req: FastifyRequest) {
  const header = req.headers.authorization;
  if (!header?.toLowerCase().startsWith("bearer ")) return;
  const token = header.slice(7).trim();
  try {
    req.auth = verifyAccessToken(token);
  } catch { /* invalid or expired — treat as guest */ }
}

/**
 * Merge all items from a guest cart into an auth cart, then delete the guest cart.
 * Uses upsert so adding the same product accumulates qty.
 */
async function mergeGuestIntoAuthCart(guestCartId: string, authCartId: string, tenantId: string) {
  const guestCart = await prisma.cart.findFirst({
    where: { id: guestCartId, tenantId, userId: null },
    include: { items: true },
  });
  if (!guestCart) return;

  for (const item of guestCart.items) {
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: authCartId, productId: item.productId } },
      create: { cartId: authCartId, productId: item.productId, qty: item.qty, unitPriceCents: item.unitPriceCents },
      update: { qty: { increment: item.qty } },
    });
  }
  await prisma.cart.delete({ where: { id: guestCart.id } });
  debugLog("cart", "guest-merged", { guestCartId, authCartId, count: guestCart.items.length });
}

/**
 * Resolve the active cart for the current request (creating one if none exists).
 * Handles guest → auth merge when the user is logged in and a guest cookie is present.
 * Sets or clears the cart_id cookie as needed.
 */
async function resolveOrCreateCart(req: FastifyRequest, reply: FastifyReply): Promise<string> {
  const tenantId = req.tenantId!;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + CART_TTL_MS);
  const guestCookieId = (req.cookies as Record<string, string>)[CART_COOKIE];

  if (req.auth) {
    const userId = req.auth.sub;

    let authCart = await prisma.cart.findFirst({
      where: { tenantId, userId, expiresAt: { gt: now } },
      select: { id: true },
    });

    if (!authCart) {
      // Try to claim an existing guest cart rather than creating a new one
      if (guestCookieId) {
        const guestCart = await prisma.cart.findFirst({
          where: { id: guestCookieId, tenantId, userId: null, expiresAt: { gt: now } },
        });
        if (guestCart) {
          authCart = await prisma.cart.update({
            where: { id: guestCart.id },
            data: { userId, updatedAt: now },
          });
          reply.clearCookie(CART_COOKIE, { path: "/" });
          debugLog("cart", "guest-cart-claimed", { cartId: authCart.id, userId });
          return authCart.id;
        }
      }
      authCart = await prisma.cart.create({ data: { tenantId, userId, expiresAt } });
      debugLog("cart", "auth-cart-created", { cartId: authCart.id, userId });
    } else if (guestCookieId) {
      // Auth cart exists + guest cookie present → merge then drop cookie
      await mergeGuestIntoAuthCart(guestCookieId, authCart.id, tenantId);
      reply.clearCookie(CART_COOKIE, { path: "/" });
    }

    return authCart.id;
  }

  // Guest path
  if (guestCookieId) {
    const existing = await prisma.cart.findFirst({
      where: { id: guestCookieId, tenantId, expiresAt: { gt: now } },
      select: { id: true },
    });
    if (existing) {
      debugLog("cart", "guest-cart-reused", { cartId: existing.id });
      return existing.id;
    }
  }

  const guestCart = await prisma.cart.create({ data: { tenantId, userId: null, expiresAt } });
  reply.setCookie(CART_COOKIE, guestCart.id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: CART_TTL_MS / 1000,
    secure: process.env.NODE_ENV === "production",
  });
  debugLog("cart", "guest-cart-created", { cartId: guestCart.id });
  return guestCart.id;
}

/** Find an active cart without creating one (for update/delete). */
async function findCartId(req: FastifyRequest): Promise<string | null> {
  const tenantId = req.tenantId!;
  const now = new Date();

  if (req.auth) {
    const cart = await prisma.cart.findFirst({
      where: { tenantId, userId: req.auth.sub, expiresAt: { gt: now } },
      select: { id: true },
    });
    return cart?.id ?? null;
  }

  const cookieId = (req.cookies as Record<string, string>)[CART_COOKIE];
  if (!cookieId) return null;
  const cart = await prisma.cart.findFirst({
    where: { id: cookieId, tenantId, expiresAt: { gt: now } },
    select: { id: true },
  });
  return cart?.id ?? null;
}

/** Full cart payload sent to clients. */
async function fetchCartPayload(cartId: string) {
  return prisma.cart.findUnique({
    where: { id: cartId },
    select: {
      id: true,
      currency: true,
      expiresAt: true,
      items: {
        select: {
          id: true,
          productId: true,
          qty: true,
          unitPriceCents: true,
          product: { select: { slug: true, name: true, images: true } },
        },
        orderBy: { id: "asc" },
      },
    },
  });
}

// ─── Route plugin ─────────────────────────────────────────────────────────────

export default async function storefrontRoutes(app: FastifyInstance) {
  app.addHook("preHandler", async (req) => {
    if (req.url.startsWith("/v1/storefront")) await resolveTenant(req);
  });

  // ── Tenant ───────────────────────────────────────────────────────────────────

  app.get("/v1/storefront/tenant", async (req) => {
    debugLog("storefront", "tenant-info", { tenantId: req.tenantId });
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.tenantId! },
      select: { slug: true, name: true, theme: true, domain: true },
    });
    if (!tenant) throw notFound();
    return tenant;
  });

  // ── Categories ───────────────────────────────────────────────────────────────

  app.get("/v1/storefront/categories", async (req) => {
    debugLog("storefront", "list-categories", { tenantId: req.tenantId });
    const rows = await prisma.category.findMany({
      where: { tenantId: req.tenantId! },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true, slug: true, name: true, tagline: true, description: true,
        coverImage: true, accent: true, siteUrl: true, parentId: true, sortOrder: true,
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
    });
    const items = rows.map(({ _count, ...r }) => ({ ...r, productCount: _count.products }));
    return { items };
  });

  app.get("/v1/storefront/categories/:slug", async (req) => {
    const params = z.object({ slug: z.string().min(1).max(160) }).parse(req.params);
    debugLog("storefront", "get-category", { slug: params.slug });
    const cat = await prisma.category.findFirst({
      where: { tenantId: req.tenantId!, slug: params.slug },
      select: { id: true, slug: true, name: true, tagline: true, description: true, coverImage: true, accent: true, siteUrl: true },
    });
    if (!cat) throw notFound("Category not found");
    return cat;
  });

  // ── Products ─────────────────────────────────────────────────────────────────

  app.get("/v1/storefront/products", async (req) => {
    const q = ListQuery.parse(req.query);
    debugLog("storefront", "list-products", { tenantId: req.tenantId, q });

    const where = {
      tenantId: req.tenantId!,
      status: "ACTIVE" as const,
      ...(q.category ? { category: { slug: q.category } } : {}),
      ...(q.q ? { OR: [
        { name: { contains: q.q, mode: "insensitive" as const } },
        { description: { contains: q.q, mode: "insensitive" as const } },
      ] } : {}),
    };

    const items = await prisma.product.findMany({
      where, take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, slug: true, name: true, priceCents: true, compareAtCents: true,
        currency: true, images: true, inventory: true,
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
    debugLog("storefront", "get-product", { slug: params.slug });
    const product = await prisma.product.findFirst({
      where: { tenantId: req.tenantId!, slug: params.slug, status: "ACTIVE" },
      select: {
        id: true, slug: true, name: true, description: true, priceCents: true,
        compareAtCents: true, currency: true, images: true, inventory: true, attributes: true,
        category: { select: { slug: true, name: true } },
      },
    });
    if (!product) throw notFound("Product not found");
    return product;
  });

  // ── Cart ─────────────────────────────────────────────────────────────────────

  /** POST /v1/storefront/cart — add item (creates cart if absent, merges on login). */
  app.post("/v1/storefront/cart", async (req, reply) => {
    tryAuth(req);
    const body = AddItemBody.parse(req.body);
    debugLog("cart", "add-item", { productId: body.productId, qty: body.qty, authed: !!req.auth });

    const product = await prisma.product.findFirst({
      where: { id: body.productId, tenantId: req.tenantId!, status: "ACTIVE" },
      select: { id: true, priceCents: true },
    });
    if (!product) throw notFound("Product not found");

    const cartId = await resolveOrCreateCart(req, reply);

    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId, productId: body.productId } },
      create: { cartId, productId: body.productId, qty: body.qty, unitPriceCents: product.priceCents },
      update: { qty: { increment: body.qty }, unitPriceCents: product.priceCents },
    });

    return fetchCartPayload(cartId);
  });

  /** GET /v1/storefront/cart — read current cart. */
  app.get("/v1/storefront/cart", async (req, reply) => {
    tryAuth(req);
    debugLog("cart", "get", { authed: !!req.auth });

    const tenantId = req.tenantId!;
    const now = new Date();
    const guestCookieId = (req.cookies as Record<string, string>)[CART_COOKIE];
    let cartId: string | null = null;

    if (req.auth) {
      const authCart = await prisma.cart.findFirst({
        where: { tenantId, userId: req.auth.sub, expiresAt: { gt: now } },
        select: { id: true },
      });

      if (authCart) {
        cartId = authCart.id;
        if (guestCookieId) {
          await mergeGuestIntoAuthCart(guestCookieId, authCart.id, tenantId);
          reply.clearCookie(CART_COOKIE, { path: "/" });
        }
      } else if (guestCookieId) {
        // Claim guest cart on first auth read
        const guestCart = await prisma.cart.findFirst({
          where: { id: guestCookieId, tenantId, userId: null, expiresAt: { gt: now } },
        });
        if (guestCart) {
          const claimed = await prisma.cart.update({
            where: { id: guestCart.id },
            data: { userId: req.auth.sub, updatedAt: now },
          });
          cartId = claimed.id;
          reply.clearCookie(CART_COOKIE, { path: "/" });
          debugLog("cart", "guest-claimed-on-read", { cartId, userId: req.auth.sub });
        }
      }
    } else if (guestCookieId) {
      const guestCart = await prisma.cart.findFirst({
        where: { id: guestCookieId, tenantId, expiresAt: { gt: now } },
        select: { id: true },
      });
      cartId = guestCart?.id ?? null;
    }

    if (!cartId) return { id: null, currency: "INR", items: [] };
    return fetchCartPayload(cartId);
  });

  /** PUT /v1/storefront/cart/items/:productId — update qty (0 removes item). */
  app.put("/v1/storefront/cart/items/:productId", async (req, _reply) => {
    tryAuth(req);
    const params = CartItemParams.parse(req.params);
    const body = UpdateQtyBody.parse(req.body);
    debugLog("cart", "update-qty", { productId: params.productId, qty: body.qty });

    const cartId = await findCartId(req);
    if (!cartId) throw notFound("Cart not found");

    if (body.qty <= 0) {
      await prisma.cartItem.deleteMany({ where: { cartId, productId: params.productId } });
    } else {
      const existing = await prisma.cartItem.findUnique({
        where: { cartId_productId: { cartId, productId: params.productId } },
      });
      if (!existing) throw notFound("Item not in cart");
      await prisma.cartItem.update({
        where: { cartId_productId: { cartId, productId: params.productId } },
        data: { qty: body.qty },
      });
    }

    return fetchCartPayload(cartId);
  });

  /** DELETE /v1/storefront/cart/items/:productId — remove item. */
  app.delete("/v1/storefront/cart/items/:productId", async (req, reply) => {
    tryAuth(req);
    const params = CartItemParams.parse(req.params);
    debugLog("cart", "remove-item", { productId: params.productId });

    const cartId = await findCartId(req);
    if (!cartId) throw notFound("Cart not found");

    await prisma.cartItem.deleteMany({ where: { cartId, productId: params.productId } });
    return reply.code(204).send();
  });

  // ── Orders (authenticated user) ──────────────────────────────────────────────

  /** GET /v1/storefront/orders/me — paginated past orders for the authenticated user. */
  app.get("/v1/storefront/orders/me", async (req) => {
    requireAuth(req);
    const q = OrdersMeQuery.parse(req.query);
    debugLog("storefront", "orders-me", { userId: req.auth!.sub, tenantId: req.tenantId });

    const items = await prisma.order.findMany({
      where: { tenantId: req.tenantId!, userId: req.auth!.sub },
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, status: true, subtotalCents: true, totalCents: true,
        currency: true, createdAt: true,
        items: {
          select: {
            id: true, qty: true, unitPriceCents: true,
            product: { select: { name: true, slug: true, images: true } },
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

  /** POST /v1/storefront/checkout — create a PENDING order from the authenticated user's active cart. */
  app.post("/v1/storefront/checkout", async (req) => {
    requireAuth(req);
    const body = CheckoutBody.parse(req.body);
    const userId = req.auth!.sub;
    const tenantId = req.tenantId!;
    debugLog("checkout", "start", { userId, tenantId });

    const now = new Date();
    const cart = await prisma.cart.findFirst({
      where: { tenantId, userId, expiresAt: { gt: now } },
      include: { items: true },
    });

    if (!cart || cart.items.length === 0) {
      throw badRequest("Cart is empty");
    }

    const subtotalCents = cart.items.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);
    const totalCents = subtotalCents; // no shipping cost or tax in this phase

    const order = await prisma.order.create({
      data: {
        tenantId,
        userId,
        status: "PENDING",
        subtotalCents,
        totalCents,
        currency: cart.currency,
        shipping: body.shipping,
        billing: {},
        // TODO: set paymentRef to Stripe PaymentIntent ID once Stripe is integrated:
        //   const pi = await stripe.paymentIntents.create({
        //     amount: totalCents, currency: cart.currency.toLowerCase(),
        //     metadata: { orderId: <new id> },
        //   });
        //   paymentRef: pi.id
        items: {
          create: cart.items.map((i) => ({
            productId: i.productId,
            qty: i.qty,
            unitPriceCents: i.unitPriceCents,
          })),
        },
      },
      select: { id: true, totalCents: true, currency: true },
    });

    // TODO: keep cart until payment_intent.succeeded once Stripe is integrated
    await prisma.cart.delete({ where: { id: cart.id } });

    debugLog("checkout", "order-created", { orderId: order.id, totalCents, userId });
    return { orderId: order.id, totalCents: order.totalCents, currency: order.currency };
  });

  /** GET /v1/storefront/orders/:id — fetch a single order owned by the authenticated user. */
  app.get("/v1/storefront/orders/:id", async (req) => {
    requireAuth(req);
    const params = OrderIdParams.parse(req.params);
    debugLog("storefront", "get-order", { orderId: params.id, userId: req.auth!.sub });

    const order = await prisma.order.findFirst({
      where: { id: params.id, tenantId: req.tenantId!, userId: req.auth!.sub },
      select: {
        id: true, status: true, subtotalCents: true, totalCents: true,
        currency: true, createdAt: true, shipping: true, billing: true, paymentRef: true,
        items: {
          select: {
            id: true, qty: true, unitPriceCents: true,
            product: { select: { name: true, slug: true, images: true } },
          },
        },
      },
    });

    if (!order) throw notFound("Order not found");

    const shippingJson = order.shipping as Record<string, unknown> | null;
    const billingJson = order.billing as Record<string, unknown> | null;

    return {
      ...order,
      shipping: shippingJson && typeof shippingJson.name === "string" ? shippingJson : null,
      billing: billingJson && Object.keys(billingJson).length > 0 ? billingJson : null,
    };
  });

  // ── Checkout ──────────────────────────────────────────────────────────────

  app.post("/v1/storefront/checkout", async (req, reply) => {
    requireAuth(req);
    const body = CheckoutBody.parse(req.body);
    debugLog("checkout", "attempt", { userId: req.auth!.sub, itemCount: body.items.length });

    const productIds = body.items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, tenantId: req.tenantId!, status: "ACTIVE" },
      select: { id: true, name: true, priceCents: true, currency: true, inventory: true },
    });

    for (const item of body.items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) throw notFound(`Product ${item.productId} not found or unavailable`);
      if (product.inventory < item.qty)
        throw badRequest(`Insufficient inventory for "${product.name}"`);
    }

    const subtotalCents = body.items.reduce((sum, item) => {
      const p = products.find((p) => p.id === item.productId)!;
      return sum + p.priceCents * item.qty;
    }, 0);
    const totalCents = subtotalCents;
    const currency = products[0]!.currency.toLowerCase();

    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalCents,
      currency,
      metadata: { userId: req.auth!.sub, tenantId: req.tenantId! },
    });

    const order = await prisma.order.create({
      data: {
        tenantId: req.tenantId!,
        userId: req.auth!.sub,
        status: "PENDING",
        subtotalCents,
        totalCents,
        currency: currency.toUpperCase(),
        shipping: body.shipping,
        billing: {},
        paymentRef: paymentIntent.id,
        items: {
          create: body.items.map((item) => ({
            productId: item.productId,
            qty: item.qty,
            unitPriceCents: products.find((p) => p.id === item.productId)!.priceCents,
          })),
        },
      },
      select: { id: true },
    });

    debugLog("checkout", "order-created", { orderId: order.id, totalCents });
    return reply.code(201).send({ orderId: order.id, clientSecret: paymentIntent.client_secret });
  });

  // ── Order history ──────────────────────────────────────────────────────────

  app.get("/v1/storefront/orders/me", async (req) => {
    requireAuth(req);
    debugLog("orders/me", "fetch", { userId: req.auth!.sub });

    const orders = await prisma.order.findMany({
      where: { tenantId: req.tenantId!, userId: req.auth!.sub },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        subtotalCents: true,
        totalCents: true,
        currency: true,
        shipping: true,
        createdAt: true,
        items: {
          select: {
            id: true,
            qty: true,
            unitPriceCents: true,
            product: { select: { id: true, slug: true, name: true, images: true } },
          },
        },
      },
    });

    return { items: orders };
  });
}
