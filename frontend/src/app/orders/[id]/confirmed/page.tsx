import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Order confirmed — Puku Prints" };

interface Props {
  params: { id: string };
}

export default function OrderConfirmedPage({ params }: Props) {
  return (
    <div className="min-h-screen bg-night flex items-center justify-center px-6 py-24">
      <div className="max-w-lg w-full text-center">
        {/* Checkmark glyph */}
        <div
          className="w-16 h-16 rounded-full grid place-items-center text-night text-2xl font-bold mx-auto mb-8"
          style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
        >
          ✓
        </div>

        <h1 className="font-display text-[2.5rem] font-light tracking-tightest text-snow mb-4">
          Order confirmed
        </h1>
        <p className="text-mist text-[0.95rem] leading-relaxed mb-3">
          Thank you — your payment is being processed. You'll receive a confirmation once it's
          complete.
        </p>
        <p className="text-frost text-xs mb-10 font-mono">
          Order #{params.id}
        </p>

        <div className="flex flex-wrap gap-4 justify-center">
          <Link
            href="/account"
            className="px-8 py-3.5 rounded-full text-sm font-semibold text-night"
            style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
          >
            View my orders
          </Link>
          <Link
            href="/"
            className="px-8 py-3.5 rounded-full text-sm font-semibold text-snow border border-iron hover:border-gold/40 transition-colors"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
