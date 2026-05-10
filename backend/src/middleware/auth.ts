import type { FastifyRequest } from "fastify";
import { verifyAccessToken, type AccessClaims } from "../lib/tokens.js";
import { unauthorized, forbidden } from "../lib/errors.js";

declare module "fastify" {
  interface FastifyRequest {
    auth?: AccessClaims;
    tenantId?: string;
    tenantSlug?: string;
  }
}

export function requireAuth(req: FastifyRequest) {
  const header = req.headers.authorization;
  if (!header || !header.toLowerCase().startsWith("bearer ")) throw unauthorized();
  const token = header.slice(7).trim();
  try {
    req.auth = verifyAccessToken(token);
  } catch {
    throw unauthorized("Invalid or expired token");
  }
}

export function requireRole(...roles: string[]) {
  return (req: FastifyRequest) => {
    if (!req.auth) throw unauthorized();
    if (!roles.includes(req.auth.role)) throw forbidden();
  };
}
