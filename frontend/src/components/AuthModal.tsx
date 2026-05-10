"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { logger } from "@/lib/logger";

type Step = "identifier" | "otp";

interface Props {
  onClose: () => void;
}

const API    = process.env.NEXT_PUBLIC_API_URL    ?? "http://localhost:4000";
const TENANT = process.env.NEXT_PUBLIC_TENANT_SLUG ?? "puku";
const HDRS   = { "Content-Type": "application/json", "X-Tenant-Slug": TENANT };

export default function AuthModal({ onClose }: Props) {
  const { login } = useAuth();
  const [step, setStep]         = useState<Step>("identifier");
  const [identifier, setId]     = useState("");
  const [code, setCode]         = useState("");
  const [name, setName]         = useState("");
  const [isNewUser, setNew]     = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setLoading(true); setError(null);
    logger.debug("auth:modal", "send-code", { identifier });
    try {
      const res = await fetch(`${API}/v1/auth/send-code`, {
        method: "POST", headers: HDRS,
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Failed to send code");
      setNew(data.isNewUser);
      setStep("otp");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${API}/v1/auth/verify-code`, {
        method: "POST", headers: HDRS,
        body: JSON.stringify({
          identifier: identifier.trim(), code: code.trim(),
          ...(isNewUser && name.trim() ? { name: name.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message ?? "Invalid code");
      logger.info("auth:modal", "signed in", { userId: data.user?.id });
      login(data);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const input =
    "w-full px-4 py-[11px] rounded-[12px] border border-iron bg-charcoal text-snow text-[0.95rem] placeholder:text-frost focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold/50 transition-colors";

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog" aria-modal="true" aria-label="Sign in"
    >
      <div
        className="absolute inset-0 backdrop-blur-sm"
        style={{ background: "rgba(10,10,11,0.8)" }}
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full sm:max-w-[420px] rounded-t-[28px] sm:rounded-[28px] p-7 sm:p-8"
        style={{
          background: "rgba(17,17,20,0.96)",
          border: "1px solid rgba(201,168,76,0.15)",
          boxShadow: "0 32px 64px -24px rgba(0,0,0,0.9), 0 0 60px -20px rgba(201,168,76,0.08)",
          backdropFilter: "blur(24px)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button" aria-label="Close" onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full text-mist hover:text-snow hover:bg-charcoal transition-colors text-lg"
        >×</button>

        <div className="mb-6">
          <div
            className="w-10 h-10 rounded-[12px] grid place-items-center text-night font-bold text-lg mb-4"
            style={{ background: "linear-gradient(140deg, #c9a84c, #a07830)", boxShadow: "0 0 16px rgba(201,168,76,0.3)" }}
          >P</div>
          <h2 className="font-display text-[1.5rem] font-light tracking-tightest text-snow m-0 mb-1">
            {step === "identifier" ? "Welcome back" : isNewUser ? "Create account" : "Enter code"}
          </h2>
          <p className="text-[0.88rem] text-mist m-0">
            {step === "identifier"
              ? "Sign in or create an account"
              : `Code sent to ${identifier}`}
          </p>
        </div>

        {step === "identifier" ? (
          <form onSubmit={sendCode} className="flex flex-col gap-3">
            <div>
              <label htmlFor="auth-id" className="text-[0.82rem] font-medium text-mist block mb-[6px]">
                Email or phone
              </label>
              <input
                id="auth-id" type="text" autoFocus autoComplete="email tel"
                value={identifier}
                onChange={(e) => { setId(e.target.value); setError(null); }}
                placeholder="you@example.com or +91 98765 43210"
                className={input}
              />
            </div>
            {error && <p className="text-[0.83rem] text-red-400 m-0">{error}</p>}
            <button
              type="submit" disabled={isLoading || !identifier.trim()}
              className="mt-1 w-full py-[12px] rounded-full text-[0.9rem] font-semibold text-night transition-all duration-300 disabled:opacity-40 hover:-translate-y-[1px]"
              style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)", boxShadow: "0 8px 24px -8px rgba(201,168,76,0.4)" }}
            >
              {isLoading ? "Sending…" : "Continue →"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="flex flex-col gap-3">
            {isNewUser && (
              <div>
                <label htmlFor="auth-name" className="text-[0.82rem] font-medium text-mist block mb-[6px]">Your name</label>
                <input
                  id="auth-name" type="text" autoFocus autoComplete="name"
                  value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Your name" className={input}
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-code" className="text-[0.82rem] font-medium text-mist block mb-[6px]">6-digit code</label>
              <input
                id="auth-code" type="text" inputMode="numeric"
                autoFocus={!isNewUser} autoComplete="one-time-code" maxLength={6}
                value={code}
                onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(null); }}
                placeholder="123456"
                className={`${input} font-mono tracking-[0.25em] text-[1.1rem]`}
              />
            </div>
            {error && <p className="text-[0.83rem] text-red-400 m-0">{error}</p>}
            <button
              type="submit" disabled={isLoading || code.length !== 6}
              className="mt-1 w-full py-[12px] rounded-full text-[0.9rem] font-semibold text-night transition-all duration-300 disabled:opacity-40 hover:-translate-y-[1px]"
              style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)", boxShadow: "0 8px 24px -8px rgba(201,168,76,0.4)" }}
            >
              {isLoading ? "Verifying…" : isNewUser ? "Create account →" : "Sign in →"}
            </button>
            <button type="button" onClick={() => { setStep("identifier"); setCode(""); setError(null); }}
              className="text-[0.83rem] text-mist hover:text-snow transition-colors text-center">
              ← Different email or phone
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
