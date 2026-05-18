"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { authedPost, formatMoney, type CheckoutPayload, type CheckoutResponse } from "@/lib/api";
import { logger } from "@/lib/logger";

// Module-level — one Stripe.js instance shared across renders
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
);

const stripeAppearance = {
  theme: "night" as const,
  variables: {
    colorPrimary: "#c9a84c",
    colorBackground: "#18181c",
    colorText: "#f0f0f5",
    colorTextSecondary: "#808090",
    colorDanger: "#e55",
    borderRadius: "8px",
    fontSizeBase: "14px",
  },
  rules: {
    ".Input": { border: "1px solid #28282e", boxShadow: "none" },
    ".Input:focus": { border: "1px solid #c9a84c", boxShadow: "0 0 0 2px rgba(201,168,76,0.15)" },
  },
};

type ShippingData = {
  name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

const emptyShipping: ShippingData = {
  name: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "IN",
};

// ── Payment sub-form (must live inside <Elements>) ──────────────────────────

function PaymentForm({
  orderId,
  onError,
}: {
  orderId: string;
  onError: (msg: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [paying, setPaying] = useState(false);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setPaying(true);
    logger.debug("checkout", "confirm-payment", { orderId });

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/orders/${orderId}/confirmed`,
      },
      redirect: "if_required",
    });

    if (error) {
      logger.error("checkout", "payment-failed", { message: error.message });
      onError(error.message ?? "Payment failed. Please try again.");
      setPaying(false);
    } else {
      logger.debug("checkout", "payment-success", { orderId });
      router.push(`/orders/${orderId}/confirmed`);
    }
  };

  return (
    <form onSubmit={handlePay} className="space-y-6">
      <PaymentElement />
      {paying ? (
        <div className="w-full py-4 rounded-full text-sm font-semibold text-night text-center opacity-60"
          style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}>
          Processing…
        </div>
      ) : (
        <button
          type="submit"
          disabled={!stripe}
          className="w-full py-4 rounded-full text-sm font-semibold text-night transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-40"
          style={{
            background: "linear-gradient(135deg, #c9a84c, #a07830)",
            boxShadow: "0 8px 32px -8px rgba(201,168,76,.45)",
          }}
        >
          Pay now
        </button>
      )}
    </form>
  );
}

// ── Main checkout component ─────────────────────────────────────────────────

export default function CheckoutContent() {
  const { accessToken, isLoading: authLoading } = useAuth();
  const { items, total, clearCart } = useCart();
  const [shipping, setShipping] = useState<ShippingData>(emptyShipping);
  const [step, setStep] = useState<"shipping" | "payment">("shipping");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currency = items[0]?.currency ?? "INR";

  const field = (
    label: string,
    key: keyof ShippingData,
    opts: { placeholder?: string; required?: boolean } = {},
  ) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-mist text-xs uppercase tracking-wider">{label}</label>
      <input
        type="text"
        value={shipping[key]}
        onChange={(e) => setShipping((s) => ({ ...s, [key]: e.target.value }))}
        placeholder={opts.placeholder ?? ""}
        required={opts.required ?? true}
        className="bg-graphite border border-iron rounded-8 px-4 py-3 text-snow text-sm placeholder-frost focus:outline-none focus:border-gold/60 transition-colors"
      />
    </div>
  );

  const handleShippingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) { setError("Please sign in to continue."); return; }
    if (items.length === 0) { setError("Your cart is empty."); return; }
    setSubmitting(true);
    setError(null);
    logger.debug("checkout", "submit-shipping", { itemCount: items.length });

    try {
      const payload: CheckoutPayload = {
        items: items.map((i) => ({ productId: i.id, qty: i.quantity })),
        shipping: {
          name: shipping.name,
          line1: shipping.line1,
          ...(shipping.line2 ? { line2: shipping.line2 } : {}),
          city: shipping.city,
          state: shipping.state,
          postalCode: shipping.postalCode,
          country: shipping.country,
        },
      };
      const res = await authedPost<CheckoutResponse>(
        "/v1/storefront/checkout",
        payload,
        accessToken,
      );
      logger.debug("checkout", "order-created", { orderId: res.orderId });
      setOrderId(res.orderId);
      setClientSecret(res.clientSecret);
      setStep("payment");
      clearCart();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      logger.error("checkout", "submit-error", { message: msg });
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-night flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-iron border-t-gold rounded-full animate-spin" />
      </div>
    );
  }

  if (!accessToken) {
    return (
      <div className="min-h-screen bg-night pt-32 pb-24 px-6">
        <div className="max-w-md mx-auto text-center">
          <h1 className="font-display text-3xl font-light text-snow mb-4">Sign in to checkout</h1>
          <p className="text-mist text-sm mb-8">
            You need to be signed in to complete your purchase.
          </p>
          <a
            href="/"
            className="inline-block px-8 py-3.5 rounded-full text-sm font-semibold text-night"
            style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
          >
            Back to shop
          </a>
        </div>
      </div>
    );
  }

  if (items.length === 0 && step === "shipping") {
    return (
      <div className="min-h-screen bg-night pt-32 pb-24 px-6">
        <div className="max-w-md mx-auto text-center">
          <h1 className="font-display text-3xl font-light text-snow mb-4">Cart is empty</h1>
          <a href="/" className="text-gold hover:text-gold-light text-sm transition-colors">
            Continue shopping →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-night pt-28 pb-28 px-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-display text-[2.2rem] font-light tracking-tightest text-snow mb-10">
          {step === "shipping" ? "Checkout" : "Payment"}
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10">

          {/* ── Left: shipping or payment form ──────────────────────── */}
          <div>
            {step === "shipping" && (
              <form onSubmit={handleShippingSubmit} className="space-y-4">
                <p className="text-silk text-sm font-medium mb-6">Shipping address</p>
                {field("Full name", "name", { placeholder: "Jane Doe" })}
                {field("Address line 1", "line1", { placeholder: "123 Main St" })}
                {field("Address line 2 (optional)", "line2", { required: false, placeholder: "Apt 4B" })}
                <div className="grid grid-cols-2 gap-4">
                  {field("City", "city")}
                  {field("State / Province", "state")}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {field("Postal code", "postalCode")}
                  {field("Country code", "country", { placeholder: "IN" })}
                </div>

                {error && (
                  <p className="text-red-400 text-sm rounded-8 bg-red-950/30 border border-red-800/30 px-4 py-3">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-full text-sm font-semibold text-night mt-2 transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50"
                  style={{
                    background: "linear-gradient(135deg, #c9a84c, #a07830)",
                    boxShadow: "0 8px 32px -8px rgba(201,168,76,.45)",
                  }}
                >
                  {submitting ? "Creating order…" : "Continue to payment"}
                </button>
              </form>
            )}

            {step === "payment" && clientSecret && orderId && (
              <div>
                <p className="text-silk text-sm font-medium mb-6">Card details</p>
                {error && (
                  <p className="text-red-400 text-sm rounded-8 bg-red-950/30 border border-red-800/30 px-4 py-3 mb-4">
                    {error}
                  </p>
                )}
                <Elements
                  stripe={stripePromise}
                  options={{ clientSecret, appearance: stripeAppearance }}
                >
                  <PaymentForm orderId={orderId} onError={setError} />
                </Elements>
              </div>
            )}
          </div>

          {/* ── Right: order summary ─────────────────────────────────── */}
          <div
            className="rounded-rad-lg p-6 h-fit"
            style={{ background: "#101012", border: "1px solid #28282e" }}
          >
            <p className="text-mist text-xs uppercase tracking-wider mb-5">Order summary</p>

            <div className="space-y-4 mb-6">
              {items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-snow text-sm leading-snug truncate">{item.name}</p>
                    <p className="text-mist text-xs mt-0.5">Qty {item.quantity}</p>
                  </div>
                  <p className="text-snow text-sm font-medium shrink-0">
                    {formatMoney(item.priceCents * item.quantity, item.currency)}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t border-iron pt-4 flex justify-between items-center">
              <p className="text-mist text-sm">Total</p>
              <p className="text-snow text-lg font-semibold">
                {formatMoney(total, currency)}
              </p>
            </div>

            <p className="text-frost text-xs mt-3">+ shipping (calculated above)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
