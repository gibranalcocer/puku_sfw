import type { FastifyInstance } from "fastify";
import type Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import { stripe } from "../lib/stripe.js";
import { env } from "../config/env.js";
import { badRequest } from "../lib/errors.js";
import { debugLog } from "../lib/logger.js";

export default async function webhookRoutes(app: FastifyInstance) {
  // Capture raw body as Buffer so Stripe can verify the signature.
  // This parser is scoped to this plugin only — other routes are unaffected.
  app.addContentTypeParser(
    "application/json",
    { parseAs: "buffer" },
    (_req, body, done) => done(null, body),
  );

  app.post("/v1/webhooks/stripe", async (req, reply) => {
    const sig = req.headers["stripe-signature"] as string | undefined;
    if (!sig) throw badRequest("Missing Stripe-Signature header");

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body as Buffer,
        sig,
        env.STRIPE_WEBHOOK_SECRET,
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      debugLog("webhook", "signature-failed", { error: msg });
      throw badRequest("Webhook signature verification failed");
    }

    debugLog("webhook", "event-received", { type: event.type, id: event.id });

    if (event.type === "payment_intent.succeeded") {
      const pi = event.data.object as Stripe.PaymentIntent;

      const order = await prisma.order.findFirst({
        where: { paymentRef: pi.id },
        include: { items: true },
      });

      if (!order) {
        debugLog("webhook", "order-not-found", { paymentRef: pi.id });
        return reply.send({ received: true });
      }

      if (order.status === "PAID") {
        debugLog("webhook", "already-paid", { orderId: order.id });
        return reply.send({ received: true });
      }

      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: { status: "PAID" },
        });

        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { inventory: { decrement: item.qty } },
          });
        }

        await tx.auditLog.create({
          data: {
            tenantId: order.tenantId,
            actorId: order.userId,
            action: "order.paid",
            target: `order:${order.id}`,
            diff: { status: { from: "PENDING", to: "PAID" } },
            ip: null,
          },
        });
      });

      debugLog("webhook", "order-paid", { orderId: order.id, amount: pi.amount });
    }

    return reply.send({ received: true });
  });
}
