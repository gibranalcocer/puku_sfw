/**
 * Frontend debug logger — controlled by NEXT_PUBLIC_DEBUG_MODE=true.
 * Signature: logger.debug(scope, event, data?)
 * Use for every user action, API call, and state change.
 * Outputs to browser console only; silent in production (default).
 */

const isDebug = process.env.NEXT_PUBLIC_DEBUG_MODE === "true";

type LogData = Record<string, unknown>;

const ts = () => new Date().toISOString().slice(11, 23);

export const logger = {
  debug(scope: string, event: string, data?: LogData): void {
    if (!isDebug) return;
    const extra = data ? [data] : [];
    console.debug(`%c[DEBUG ${ts()}] [${scope}] ${event}`, "color:#c9a84c;font-size:11px", ...extra);
  },
  info(scope: string, event: string, data?: LogData): void {
    if (!isDebug) return;
    const extra = data ? [data] : [];
    console.info(`%c[INFO  ${ts()}] [${scope}] ${event}`, "color:#4a9eff;font-size:11px", ...extra);
  },
  error(scope: string, event: string, data?: LogData): void {
    const extra = data ? [data] : [];
    console.error(`[ERROR ${ts()}] [${scope}] ${event}`, ...extra);
  },
};
