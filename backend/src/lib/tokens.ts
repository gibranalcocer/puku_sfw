import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export type AccessClaims = {
  sub: string;          // user id
  tid?: string;         // active tenant id (optional for super-admin)
  role: string;
};

export function signAccessToken(claims: AccessClaims): string {
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL,
    algorithm: "HS256",
  });
}

export function verifyAccessToken(token: string): AccessClaims {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] }) as AccessClaims;
}

export function newRefreshToken(): { plain: string; hash: string } {
  const plain = crypto.randomBytes(48).toString("base64url");
  const hash = crypto.createHash("sha256").update(plain).digest("hex");
  return { plain, hash };
}

export function hashRefreshToken(plain: string): string {
  return crypto.createHash("sha256").update(plain).digest("hex");
}
