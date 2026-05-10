"use client";

import { useState, useEffect } from "react";
import { logger } from "@/lib/logger";

const COOKIE = "puku_age_v";

function readCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").some((c) => c.startsWith(`${COOKIE}=1`));
}

function writeCookie() {
  const expires = new Date(Date.now() + 365 * 86400 * 1000).toUTCString();
  document.cookie = `${COOKIE}=1; path=/; expires=${expires}; SameSite=Lax`;
}

interface Props {
  onVerified?: () => void;
}

export default function AgeGate({ onVerified }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!readCookie()) setVisible(true);
  }, []);

  const accept = () => {
    writeCookie();
    logger.info("age-gate", "accepted");
    setVisible(false);
    onVerified?.();
  };

  const deny = () => {
    logger.debug("age-gate", "denied");
    if (typeof window !== "undefined") window.history.back();
  };

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center px-4"
      style={{ background: "rgba(10,10,11,0.97)", backdropFilter: "blur(12px)" }}
    >
      <div
        className="max-w-md w-full rounded-rad-lg p-10 text-center"
        style={{
          background: "rgba(28,28,33,0.95)",
          border: "1px solid rgba(201,168,76,0.2)",
          boxShadow: "0 40px 80px -20px rgba(0,0,0,0.8), 0 0 60px -20px rgba(201,168,76,0.1)",
        }}
      >
        <div
          className="w-14 h-14 rounded-rad grid place-items-center text-night font-bold text-xl mx-auto mb-6"
          style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
        >
          18+
        </div>

        <h2 className="font-display text-[1.8rem] font-light tracking-tightest text-snow mb-3">
          Adults only
        </h2>
        <p className="text-mist text-[0.9rem] leading-relaxed mb-8">
          This section contains adult content. You must be 18 years or older to continue. By entering you confirm you are of legal age in your jurisdiction.
        </p>

        <div className="flex flex-col gap-3">
          <button
            onClick={accept}
            className="w-full py-3.5 rounded-full text-[0.9rem] font-semibold text-night transition-all duration-300 hover:-translate-y-0.5"
            style={{
              background: "linear-gradient(135deg, #c9a84c, #a07830)",
              boxShadow: "0 8px 24px -8px rgba(201,168,76,0.45)",
            }}
          >
            I am 18 or older — Enter
          </button>
          <button
            onClick={deny}
            className="w-full py-3 text-[0.85rem] text-mist hover:text-snow transition-colors"
          >
            I am under 18 — Leave
          </button>
        </div>

        <p className="text-[0.72rem] text-frost mt-6 leading-relaxed">
          Your age confirmation is stored locally and never shared.
        </p>
      </div>
    </div>
  );
}
