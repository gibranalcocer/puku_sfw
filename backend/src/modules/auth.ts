import type { FastifyInstance } from "fastify";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signAccessToken, newRefreshToken, hashRefreshToken } from "../lib/tokens.js";
import { badRequest, conflict, unauthorized } from "../lib/errors.js";
import { env } from "../config/env.js";
import { debugLog } from "../lib/logger.js";
import { resolveTenant } from "../middleware/tenant.js";

// ─── Regex helpers ──────────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeIdentifier(raw: string): { normalized: string; isEmail: boolean } {
  const isEmail = EMAIL_RE.test(raw.trim());
  return { normalized: isEmail ? raw.trim().toLowerCase() : raw.trim(), isEmail };
}

// ─── Request schemas ─────────────────────────────────────────────────────────

const RegisterSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(120).optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const RefreshSchema = z.object({
  refreshToken: z.string().min(20),
});

const SendCodeSchema = z.object({
  identifier: z.string().min(3).max(254), // email or phone number
});

const VerifyCodeSchema = z.object({
  identifier: z.string().min(3).max(254),
  code: z.string().length(6),
  name: z.string().min(1).max(120).optional(),
});

// ─── Route handlers ──────────────────────────────────────────────────────────

export default async function authRoutes(app: FastifyInstance) {

  // ── Legacy password-based register ─────────────────────────────────────────
  app.post("/v1/auth/register", async (req) => {
    await resolveTenant(req);
    const body = RegisterSchema.parse(req.body);
    debugLog("auth", "register attempt", { email: body.email });

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) throw conflict("An account with that email already exists");

    const passwordHash = await argon2.hash(body.password, { type: argon2.argon2id });
    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        name: body.name ?? null,
        memberships: {
          create: { tenantId: req.tenantId!, role: "CUSTOMER" },
        },
      },
      select: { id: true, email: true, phone: true, name: true },
    });

    debugLog("auth", "register success", { userId: user.id });
    return issueTokens(user.id, req.tenantId!, "CUSTOMER", req.headers["user-agent"], req.ip);
  });

  // ── Legacy password-based login ─────────────────────────────────────────────
  app.post("/v1/auth/login", async (req) => {
    await resolveTenant(req);
    const body = LoginSchema.parse(req.body);
    debugLog("auth", "login attempt", { email: body.email });

    const user = await prisma.user.findUnique({
      where: { email: body.email },
      include: {
        memberships: { where: { tenantId: req.tenantId! }, take: 1 },
      },
    });
    if (!user || user.status !== "ACTIVE") throw unauthorized("Invalid credentials");
    if (!user.passwordHash) throw unauthorized("This account uses OTP sign-in. Use /v1/auth/send-code.");

    const ok = await argon2.verify(user.passwordHash, body.password);
    if (!ok) throw unauthorized("Invalid credentials");

    const membership = user.memberships[0];
    const role = membership?.role ?? "CUSTOMER";

    // auto-link as a customer if the user logs into a tenant they aren't in yet
    if (!membership) {
      await prisma.membership.create({
        data: { userId: user.id, tenantId: req.tenantId!, role: "CUSTOMER" },
      });
    }

    debugLog("auth", "login success", { userId: user.id });
    return issueTokens(user.id, req.tenantId!, role, req.headers["user-agent"], req.ip);
  });

  // ── OTP: send verification code ─────────────────────────────────────────────
  app.post("/v1/auth/send-code", async (req) => {
    await resolveTenant(req);
    const { identifier: rawIdentifier } = SendCodeSchema.parse(req.body);
    const { normalized, isEmail } = normalizeIdentifier(rawIdentifier);
    debugLog("auth", "send-code requested", { identifier: normalized, isEmail });

    // Look up existing user
    const existing = await prisma.user.findFirst({
      where: isEmail ? { email: normalized } : { phone: normalized },
    });

    // Expire any outstanding codes for this identifier
    await prisma.verificationCode.updateMany({
      where: { identifier: normalized, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.verificationCode.create({
      data: { identifier: normalized, code, expiresAt },
    });

    // Dev: print to terminal. Prod: replace with SES/Twilio.
    process.stdout.write(
      `\n┌─── OTP CODE ────────────────────────────┐\n` +
      `│  To:      ${normalized.padEnd(31)}│\n` +
      `│  Code:    ${code.padEnd(31)}│\n` +
      `│  Expires: 10 minutes                    │\n` +
      `└─────────────────────────────────────────┘\n\n`,
    );

    debugLog("auth", "send-code issued", { identifier: normalized, code });

    return {
      message: "Verification code sent",
      isNewUser: !existing,
      expiresIn: 600,
    };
  });

  // ── OTP: verify code and issue session ─────────────────────────────────────
  app.post("/v1/auth/verify-code", async (req) => {
    await resolveTenant(req);
    const body = VerifyCodeSchema.parse(req.body);
    const { normalized, isEmail } = normalizeIdentifier(body.identifier);
    debugLog("auth", "verify-code attempt", { identifier: normalized });

    const record = await prisma.verificationCode.findFirst({
      where: {
        identifier: normalized,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) throw badRequest("Code expired or not found. Request a new one.");

    if (record.attempts >= 5) {
      throw badRequest("Too many incorrect attempts. Please request a new code.");
    }

    if (record.code !== body.code) {
      await prisma.verificationCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      debugLog("auth", "verify-code wrong", { identifier: normalized, attempts: record.attempts + 1 });
      throw badRequest("Invalid verification code");
    }

    // Consume the code
    await prisma.verificationCode.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });

    // Find or create user
    let userId: string;
    let role = "CUSTOMER";

    const existing = await prisma.user.findFirst({
      where: isEmail ? { email: normalized } : { phone: normalized },
      include: { memberships: { where: { tenantId: req.tenantId! }, take: 1 } },
    });

    if (existing) {
      userId = existing.id;
      role = existing.memberships[0]?.role ?? "CUSTOMER";
      if (!existing.memberships[0]) {
        await prisma.membership.create({
          data: { userId, tenantId: req.tenantId!, role: "CUSTOMER" },
        });
      }
      debugLog("auth", "verify-code: existing user signed in", { userId });
    } else {
      const created = await prisma.user.create({
        data: {
          ...(isEmail ? { email: normalized } : { phone: normalized }),
          name: body.name ?? null,
          memberships: { create: { tenantId: req.tenantId!, role: "CUSTOMER" } },
        },
        select: { id: true },
      });
      userId = created.id;
      debugLog("auth", "verify-code: new user created", { userId });
    }

    return issueTokens(userId, req.tenantId!, role, req.headers["user-agent"], req.ip);
  });

  // ── Refresh ─────────────────────────────────────────────────────────────────
  app.post("/v1/auth/refresh", async (req) => {
    const body = RefreshSchema.parse(req.body);
    const hash = hashRefreshToken(body.refreshToken);
    debugLog("auth", "refresh requested");

    const session = await prisma.session.findUnique({
      where: { refreshHash: hash },
      include: { user: { include: { memberships: true } } },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw unauthorized("Refresh token is invalid or expired");
    }

    await prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    const tenantId = session.user.memberships[0]?.tenantId;
    const role = session.user.memberships[0]?.role ?? "CUSTOMER";
    if (!tenantId) throw badRequest("User has no tenant memberships");

    debugLog("auth", "refresh success", { userId: session.userId });
    return issueTokens(session.user.id, tenantId, role, req.headers["user-agent"], req.ip);
  });

  // ── Logout ──────────────────────────────────────────────────────────────────
  app.post("/v1/auth/logout", async (req, reply) => {
    const body = RefreshSchema.parse(req.body);
    const hash = hashRefreshToken(body.refreshToken);
    await prisma.session.updateMany({
      where: { refreshHash: hash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    debugLog("auth", "logout — session revoked");
    return reply.code(204).send();
  });
}

// ─── Token issuance helper ───────────────────────────────────────────────────

async function issueTokens(
  userId: string,
  tenantId: string,
  role: string,
  ua?: string,
  ip?: string,
) {
  const accessToken = signAccessToken({ sub: userId, tid: tenantId, role });
  const { plain, hash } = newRefreshToken();
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL * 1000);

  await prisma.session.create({
    data: { userId, refreshHash: hash, ip: ip ?? null, userAgent: ua ?? null, expiresAt },
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, phone: true, name: true },
  });

  return {
    accessToken,
    refreshToken: plain,
    expiresIn: env.JWT_ACCESS_TTL,
    tokenType: "Bearer",
    user,
  };
}
