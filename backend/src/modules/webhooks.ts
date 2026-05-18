import type { FastifyInstance } from "fastify";
import Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import { env } from "../config/env.js";
import { debugLog } from "../lib/logger.js";

export default async function webhookRoutes(app: FastifyInstance) {
  // Stripe requires the raw request body to verify the webhook signature.
  // Override the JSON parser for this plugin scope only — other routes are unaffected.
  app.addContentTypeParser(
    "application/json",
    { parseAs: "buffer" },
    (_req, body, done) => done(null, body),
  );

  const stripeClient = env.STRIPE_SECRET_KEY
    ? new Stripe(env.STRIPE_SECRET_KEY, {
        // TODO: update to match the Stripe API version in your dashboard when going live
        apiVersion: "2024-06-20" as Stripe.LatestApiVersion,
      })
    : null;

  app.post("/v1/webhooks/stripe", async (req, reply) => {
    if (!stripeClient || !env.STRIPE_WEBHOOK_SECRET) {
      req.log.warn("stripe-webhook: STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET not set");
      return reply.code(503).send({
        error: { code: "not_configured", message: "Stripe is not configured" },
      });
    }

    const sig = req.headers["stripe-signature"] as string | undefined;
    if (!sig) {
      return reply.code(400).send({
        error: { code: "missing_signature", message: "Missing stripe-signature header" },
      });
    }

    let event: Stripe.Event;
    try {
      event = stripeClient.webhooks.constructEvent(
        req.body as Buffer,
        sig,
        env.STRIPE_WEBHOOK_SECRET,
      );
    } catch (err) {
      debugLog("webhook", "stripe-sig-failed", { err: String(err) });
      return reply.code(400).send({
        error: { code: "bad_signature", message: "Webhook signature verification failed" },
      });
    }

    debugLog("webhook", "stripe-event", { type: event.type, id: event.id });

    if (event.type === "payment_intent.succeeded") {
      const pi = event.data.object as Stripe.PaymentIntent;

      // TODO: when creating PaymentIntent, store orderId in pi.metadata.orderId and
      // find the order by metadata instead of paymentRef for a single indexed lookup.
      const order = await prisma.order.findFirst({
        where: { paymentRef: pi.id },
        select: { id: true, status: true },
      });

      if (!order) {
        debugLog("webhook", "stripe-order-not-found", { piId: pi.id });
      } else if (order.status !== "PENDING") {
        debugLog("webhook", "stripe-order-already-processed", { orderId: order.id, status: order.status });
      } else {
        await prisma.order.update({
          where: { id: order.id },
          data: { status: "PAID" },
        });
        debugLog("webhook", "stripe-order-marked-paid", { orderId: order.id, piId: pi.id });
      }
    } else if (event.type === "payment_intent.payment_failed") {
      const pi = event.data.object as Stripe.PaymentIntent;
      debugLog("webhook", "stripe-payment-failed", { piId: pi.id });
      // TODO: mark order CANCELLED after max retry attempts are exhausted
    } else {
      debugLog("webhook", "stripe-unhandled-event", { type: event.type });
    }

    return { received: true };
  });
}
