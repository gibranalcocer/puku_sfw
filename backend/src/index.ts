import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import sensible from "@fastify/sensible";
import rateLimit from "@fastify/rate-limit";
import cookie from "@fastify/cookie";
import { ZodError } from "zod";

import { env, corsOrigins } from "./config/env.js";
import { HttpError } from "./lib/errors.js";
import { prisma } from "./lib/prisma.js";
import { redis } from "./lib/redis.js";

import healthRoutes from "./modules/health.js";
import authRoutes from "./modules/auth.js";
import storefrontRoutes from "./modules/storefront.js";
import adminRoutes from "./modules/admin.js";
import webhookRoutes from "./modules/webhooks.js";

async function buildServer() {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport:
        env.NODE_ENV === "development"
          ? { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:HH:MM:ss" } }
          : undefined,
    },
    trustProxy: true,
    bodyLimit: 1_000_000, // 1MB
  });

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: corsOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Tenant-Slug", "X-Request-Id"],
  });
  await app.register(cookie);
  await app.register(sensible);
  await app.register(rateLimit, {
    max: env.NODE_ENV === "production" ? 120 : 600,
    timeWindow: "1 minute",
    redis,
    keyGenerator: (req) => {
      const auth = req.headers.authorization;
      if (auth) return `auth:${auth}`;
      return `ip:${req.ip}`;
    },
  });

  // Echo X-Request-Id
  app.addHook("onRequest", async (req, reply) => {
    const id = (req.headers["x-request-id"] as string) || req.id;
    reply.header("X-Request-Id", id);
  });

  // Routes — webhooks first so its raw-body parser is scoped before anything else
  await app.register(webhookRoutes);
  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(storefrontRoutes);
  await app.register(adminRoutes);
  await app.register(webhookRoutes);

  // Error mapping
  app.setErrorHandler((err, req, reply) => {
    if (err instanceof HttpError) {
      return reply.code(err.statusCode).send({
        error: { code: err.code, message: err.message, details: err.details },
      });
    }
    if (err instanceof ZodError) {
      return reply.code(400).send({
        error: { code: "validation_error", message: "Invalid request", details: err.flatten() },
      });
    }
    if ((err as any).statusCode === 429) {
      return reply.code(429).send({ error: { code: "rate_limited", message: "Too many requests" } });
    }
    req.log.error({ err }, "Unhandled error");
    return reply.code(500).send({ error: { code: "internal_error", message: "Internal server error" } });
  });

  app.setNotFoundHandler((_req, reply) => {
    reply.code(404).send({ error: { code: "not_found", message: "Route not found" } });
  });

  return app;
}

async function main() {
  const app = await buildServer();
  try {
    await app.listen({ port: env.PORT, host: "0.0.0.0" });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  const shutdown = async (signal: string) => {
    app.log.info(`${signal} received — shutting down`);
    try {
      await app.close();
      await prisma.$disconnect();
      await redis.quit();
    } catch (e) {
      app.log.error(e);
    }
    process.exit(0);
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main();
