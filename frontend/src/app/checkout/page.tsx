"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { useCart, cartItemKey } from "@/context/CartContext";
import { apiCheckout, formatMoney, type ShippingAddress, type CheckoutResult } from "@/lib/api";
import { logger } from "@/lib/logger";

// ─── Validation schema ─────────────────────────────────────────────────────────

const ShippingSchema = z.object({
  name:         z.string().min(2,  "Full name is required"),
  addressLine1: z.string().min(5,  "Street address is required"),
  city:         z.string().min(2,  "City is required"),
  state:        z.string().min(2,  "State is required"),
  pinCode:      z.string().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  phone:        z.string().regex(/^\+?[\d\s\-()]{7,20}$/, "Enter a valid phone number"),
});

type FormFields = { [K in keyof ShippingAddress]: string };
type FieldErrors = Partial<Record<keyof FormFields, string>>;

const EMPTY_FORM: FormFields = {
  name: "", addressLine1: "", city: "", state: "", pinCode: "", phone: "",
};

// ─── Step indicator ────────────────────────────────────────────────────────────

function StepDot({ n, current }: { n: number; current: number }) {
  const done    = n < current;
  const active  = n === current;
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-7 h-7 rounded-full grid place-items-center text-xs font-semibold transition-all duration-300"
        style={{
          background: done ? "#c9a84c" : active ? "rgba(201,168,76,.15)" : "rgba(40,40,46,.5)",
          border:     active ? "1.5px solid #c9a84c" : done ? "none" : "1.5px solid rgba(40,40,46,1)",
          color:      done ? "#0a0a0b" : active ? "#c9a84c" : "#4a4a58",
        }}
      >
        {done ? "✓" : n}
      </div>
      <span
        className="text-xs font-medium hidden sm:block transition-colors duration-300"
        style={{ color: active ? "#e8e8f0" : done ? "#c9a84c" : "#4a4a58" }}
      >
        {n === 1 ? "Shipping" : n === 2 ? "Review" : "Payment"}
      </span>
    </div>
  );
}

function StepConnector({ done }: { done: boolean }) {
  return (
    <div
      className="flex-1 h-px mx-2 transition-all duration-300"
      style={{ background: done ? "#c9a84c" : "rgba(40,40,46,1)" }}
    />
  );
}

// ─── Input component ────────────────────────────────────────────────────────────

function Field({
  label, name, value, onChange, error, type = "text", placeholder,
}: {
  label: string; name: string; value: string;
  onChange: (v: string) => void; error?: string;
  type?: string; placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-mist tracking-wide" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={name}
        className="w-full px-4 py-3 rounded-12 text-sm text-snow placeholder-frost outline-none transition-all duration-200"
        style={{
          background: "rgba(24,24,28,.8)",
          border: error ? "1px solid rgba(248,113,113,.5)" : "1px solid rgba(40,40,46,1)",
          boxShadow: error ? "0 0 0 3px rgba(248,113,113,.08)" : "none",
        }}
        onFocus={(e) => {
          if (!error) {
            e.currentTarget.style.border = "1px solid rgba(201,168,76,.5)";
            e.currentTarget.style.boxShadow = "0 0 0 3px rgba(201,168,76,.08)";
          }
        }}
        onBlur={(e) => {
          if (!error) {
            e.currentTarget.style.border = "1px solid rgba(40,40,46,1)";
            e.currentTarget.style.boxShadow = "none";
          }
        }}
      />
      {error && <p className="text-red-400 text-2xs">{error}</p>}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────────

export default function CheckoutPage() {
  const { user, accessToken, isLoading } = useAuth();
  const { items, total, clearCart } = useCart();
  const router = useRouter();

  const [step, setStep]         = useState<1 | 2 | 3>(1);
  const [form, setForm]         = useState<FormFields>(EMPTY_FORM);
  const [errors, setErrors]     = useState<FieldErrors>({});
  const [shipping, setShipping] = useState<ShippingAddress | null>(null);
  const [result, setResult]     = useState<CheckoutResult | null>(null);
  const [submitting, setSub]    = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Auth guard
  useEffect(() => {
    if (!isLoading && !user) {
      logger.debug("checkout", "unauthenticated-redirect");
      router.replace("/");
    }
  }, [user, isLoading, router]);

  // Redirect if cart is empty (and auth has resolved)
  useEffect(() => {
    if (!isLoading && user && items.length === 0 && step === 1) {
      logger.debug("checkout", "empty-cart-redirect");
      router.replace("/");
    }
  }, [isLoading, user, items.length, step, router]);

  const setField = (name: keyof FormFields) => (value: string) => {
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  // ── Step 1 submit: validate shipping form ──────────────────────────────────
  function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    logger.debug("checkout", "step1-validate");

    const result = ShippingSchema.safeParse(form);
    if (!result.success) {
      const mapped: FieldErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof FormFields;
        if (!mapped[key]) mapped[key] = issue.message;
      }
      setErrors(mapped);
      return;
    }
    setShipping(result.data);
    setStep(2);
    logger.debug("checkout", "step1-complete");
  }

  // ── Step 2 submit: place order via API ────────────────────────────────────
  async function handleStep2Submit() {
    if (!shipping || !accessToken) return;
    setSub(true);
    setApiError(null);
    logger.debug("checkout", "placing-order");
    try {
      const res = await apiCheckout(shipping, accessToken);
      setResult(res);
      clearCart();
      setStep(3);
      logger.debug("checkout", "order-placed", { orderId: res.orderId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      logger.error("checkout", "place-order-error", { err: msg });
      setApiError(msg);
    } finally {
      setSub(false);
    }
  }

  if (isLoading || (!user && !isLoading)) return null;

  const currency = items[0]?.currency ?? "INR";

  return (
    <div className="min-h-screen bg-night pt-24 pb-24 px-6">
      <div className="max-w-xl mx-auto">

        {/* ── Step indicator ── */}
        <div className="flex items-center mb-10">
          <StepDot n={1} current={step} />
          <StepConnector done={step > 1} />
          <StepDot n={2} current={step} />
          <StepConnector done={step > 2} />
          <StepDot n={3} current={step} />
        </div>

        {/* ═══ STEP 1: Shipping address ═══════════════════════════════════════ */}
        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="space-y-5" noValidate>
            <h1 className="font-display font-light text-snow text-3xl mb-6">Shipping details</h1>

            <Field
              label="Full name"
              name="name"
              value={form.name}
              onChange={setField("name")}
              error={errors.name}
              placeholder="Aryan Sharma"
            />
            <Field
              label="Street address"
              name="addressLine1"
              value={form.addressLine1}
              onChange={setField("addressLine1")}
              error={errors.addressLine1}
              placeholder="42 Bandra West, near Carter Road"
            />
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="City"
                name="city"
                value={form.city}
                onChange={setField("city")}
                error={errors.city}
                placeholder="Mumbai"
              />
              <Field
                label="State"
                name="state"
                value={form.state}
                onChange={setField("state")}
                error={errors.state}
                placeholder="Maharashtra"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="PIN code"
                name="pinCode"
                value={form.pinCode}
                onChange={setField("pinCode")}
                error={errors.pinCode}
                placeholder="400050"
                type="tel"
              />
              <Field
                label="Phone"
                name="phone"
                value={form.phone}
                onChange={setField("phone")}
                error={errors.phone}
                placeholder="+91 98765 43210"
                type="tel"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full text-sm font-semibold text-night transition-all duration-300 hover:-translate-y-0.5 active:scale-95 mt-4"
              style={{
                background: "linear-gradient(135deg, #c9a84c, #a07830)",
                boxShadow: "0 8px 28px -8px rgba(201,168,76,.45)",
              }}
            >
              Continue to review
            </button>
          </form>
        )}

        {/* ═══ STEP 2: Order summary ═══════════════════════════════════════════ */}
        {step === 2 && shipping && (
          <div className="space-y-6">
            <h1 className="font-display font-light text-snow text-3xl">Review order</h1>

            {/* Items */}
            <div className="rounded-2xl border border-iron overflow-hidden" style={{ background: "rgba(16,16,18,.9)" }}>
              <div className="px-5 py-3.5 border-b border-iron">
                <p className="text-xs font-semibold text-snow uppercase tracking-wider">
                  {items.length} item{items.length !== 1 ? "s" : ""}
                </p>
              </div>
              <div className="divide-y divide-iron/40">
                {items.map((item) => {
                  const img = item.images[0];
                  return (
                    <div key={cartItemKey(item)} className="flex gap-4 px-5 py-3.5 items-center">
                      <div className="relative w-12 h-16 rounded-8 overflow-hidden bg-charcoal flex-shrink-0">
                        {img?.url ? (
                          <Image src={img.url} alt={img.alt ?? item.name} fill className="object-cover" sizes="48px" unoptimized />
                        ) : (
                          <div className="absolute inset-0 bg-graphite" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-snow text-sm font-medium line-clamp-1">{item.name}</p>
                        <p className="text-mist text-xs mt-0.5">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-snow text-sm font-semibold flex-shrink-0">
                        {formatMoney(item.priceCents * item.quantity, item.currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="px-5 py-4 border-t border-iron flex justify-between items-center" style={{ background: "rgba(10,10,12,.6)" }}>
                <span className="text-mist text-sm">Total</span>
                <span className="text-snow text-base font-semibold">{formatMoney(total, currency)}</span>
              </div>
            </div>

            {/* Shipping recap */}
            <div className="rounded-2xl border border-iron overflow-hidden" style={{ background: "rgba(16,16,18,.9)" }}>
              <div className="px-5 py-3.5 border-b border-iron flex items-center justify-between">
                <p className="text-xs font-semibold text-snow uppercase tracking-wider">Ship to</p>
                <button onClick={() => setStep(1)} className="text-2xs text-gold hover:underline">Edit</button>
              </div>
              <div className="px-5 py-4 text-sm text-mist space-y-0.5">
                <p className="text-snow font-medium">{shipping.name}</p>
                <p>{shipping.addressLine1}</p>
                <p>{shipping.city}, {shipping.state} — {shipping.pinCode}</p>
                <p className="text-frost text-xs">{shipping.phone}</p>
              </div>
            </div>

            {apiError && (
              <p className="text-red-400 text-sm text-center">{apiError}</p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setStep(1)}
                className="flex-1 py-3.5 rounded-full text-sm font-medium text-mist border border-iron hover:border-gold/30 hover:text-snow transition-all duration-200"
              >
                Back
              </button>
              <button
                onClick={handleStep2Submit}
                disabled={submitting}
                className="flex-[2] py-3.5 rounded-full text-sm font-semibold text-night transition-all duration-300 hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, #c9a84c, #a07830)",
                  boxShadow: "0 8px 28px -8px rgba(201,168,76,.45)",
                }}
              >
                {submitting ? "Placing order…" : "Continue to payment"}
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 3: Payment placeholder ════════════════════════════════════ */}
        {step === 3 && result && (
          <div className="space-y-6 text-center">
            {/* Success header */}
            <div>
              <div
                className="w-16 h-16 rounded-full grid place-items-center text-2xl mx-auto mb-5"
                style={{
                  background: "linear-gradient(135deg, rgba(201,168,76,.2), rgba(160,120,48,.1))",
                  border: "1.5px solid rgba(201,168,76,.35)",
                }}
              >
                ✓
              </div>
              <h1 className="font-display font-light text-snow text-3xl mb-2">Order placed</h1>
              <p className="text-mist text-sm">
                Order <span className="font-mono text-snow">#{result.orderId.slice(0, 8).toUpperCase()}</span>
              </p>
            </div>

            {/* Payment placeholder card */}
            <div
              className="rounded-2xl border p-8 text-left"
              style={{
                background: "rgba(16,16,18,.9)",
                border: "1px solid rgba(201,168,76,.18)",
                boxShadow: "0 0 60px -20px rgba(201,168,76,.1)",
              }}
            >
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-8 grid place-items-center text-sm"
                  style={{ background: "rgba(201,168,76,.12)", border: "1px solid rgba(201,168,76,.25)" }}>
                  💳
                </div>
                <p className="text-snow font-semibold text-sm">Payment</p>
              </div>

              <p className="text-mist text-sm leading-relaxed mb-6">
                Payment coming soon — Stripe integration arrives in the next phase. Your order has been saved and we'll notify you when payment goes live.
              </p>

              <div className="flex justify-between items-center py-3 border-t border-iron">
                <span className="text-mist text-sm">Amount due</span>
                <span className="text-gold font-semibold text-base">
                  {formatMoney(result.totalCents, result.currency)}
                </span>
              </div>
            </div>

            {/* CTA buttons */}
            <div className="flex flex-col gap-3 pt-2">
              <Link
                href={`/order/${result.orderId}`}
                className="block w-full py-3.5 rounded-full text-sm font-semibold text-night text-center transition-all duration-300 hover:-translate-y-0.5"
                style={{
                  background: "linear-gradient(135deg, #c9a84c, #a07830)",
                  boxShadow: "0 8px 28px -8px rgba(201,168,76,.45)",
                }}
              >
                View order details
              </Link>
              <Link
                href="/"
                className="block w-full py-3 text-center text-sm text-mist hover:text-snow transition-colors"
              >
                Continue browsing
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
