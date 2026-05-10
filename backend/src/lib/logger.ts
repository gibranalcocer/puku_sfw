import { env } from "../config/env.js";

/**
 * Debug logger — only emits when DEBUG_MODE=true.
 * Use `debugLog` for any action: incoming request params, OTP codes, cache hits, etc.
 * In production set DEBUG_MODE=false (default) so nothing leaks.
 */
export function debugLog(scope: string, event: string, data?: Record<string, unknown>): void {
  if (!env.DEBUG_MODE) return;
  const ts = new Date().toISOString().slice(11, 23); // HH:MM:SS.mmm
  const suffix = data ? ` ${JSON.stringify(data)}` : "";
  process.stdout.write(`[DEBUG ${ts}] [${scope}] ${event}${suffix}\n`);
}
