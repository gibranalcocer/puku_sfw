import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";

export default async function healthRoutes(app: FastifyInstance) {
  app.get("/health", async () => ({ status: "ok", uptime: process.uptime() }));

  app.get("/health/ready", async (_req, reply) => {
    const checks = await Promise.allSettled([
      prisma.$queryRaw`SELECT 1`,
      redis.ping(),
    ]);
    const db = checks[0].status === "fulfilled";
    const cache = checks[1].status === "fulfilled";
    const ok = db && cache;
    return reply.code(ok ? 200 : 503).send({ ok, db, cache });
  });
}
