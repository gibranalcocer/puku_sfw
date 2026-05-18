"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getOrder, formatMoney, type OrderDetail } from "@/lib/api";
import { logger } from "@/lib/logger";

const STATUS_PILL: Record<NonNullable<OrderDetail["status"]>, string> = {
  PENDING:   "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  PAID:      "text-ok      border-ok/30            bg-ok/10",
  FULFILLED: "text-blue-400 border-blue-500/30    bg-blue-500/10",
  CANCELLED: "text-red-400  border-red-500/30     bg-red-500/10",
  REFUNDED:  "text-mist     border-iron            bg-graphite",
};

const STATUS_LABEL: Record<NonNullable<OrderDetail["status"]>, string> = {
  PENDING:   "Awaiting payment",
  PAID:      "Payment confirmed",
  FULFILLED: "Shipped",
  CANCELLED: "Cancelled",
  REFUNDED:  "Refunded",
};

export default function OrderPage() {
  const { user, accessToken, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [order, setOrder]       = useState<OrderDetail | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError]       = useState<string | null>(null);

  // Auth guard
  useEffect(() => {
    if (!isLoading && !user) {
      logger.debug("order", "unauthenticated-redirect");
      router.replace("/");
    }
  }, [user, isLoading, router]);

  // Fetch order
  useEffect(() => {
    if (!accessToken || !params.id) return;
    setFetching(true);
    setError(null);
    getOrder(params.id, accessToken)
      .then((data) => {
        logger.debug("order", "loaded", { orderId: data.id });
        setOrder(data);
      })
      .catch((err) => {
        logger.error("order", "fetch-error", { err: String(err) });
        setError("Order not found or you don't have access.");
      })
      .finally(() => setFetching(false));
  }, [accessToken, params.id]);

  if (isLoading || (!user && !isLoading)) return null;

  return (
    <div className="min-h-screen bg-night pt-28 pb-24 px-6">
      <div className="max-w-2xl mx-auto">

        {/* Back */}
        <Link
          href="/account"
          className="inline-flex items-center gap-2 text-xs font-medium text-mist hover:text-gold transition-colors duration-200 mb-8 group"
        >
          <span className="inline-block transition-transform duration-200 group-hover:-translate-x-1">←</span>
          Order history
        </Link>

        {/* Loading */}
        {fetching && (
          <div className="space-y-4">
            <div className="h-10 w-1/2 rounded-8 bg-charcoal animate-pulse" />
            <div className="h-48 rounded-16 bg-charcoal animate-pulse" />
          </div>
        )}

        {/* Error */}
        {error && !fetching && (
          <div className="py-16 text-center rounded-2xl border border-iron">
            <p className="text-mist text-sm mb-4">{error}</p>
            <Link href="/account" className="text-xs text-gold hover:underline">
              Back to account
            </Link>
          </div>
        )}

        {/* Order detail */}
        {order && !fetching && (
          <>
            {/* ── Header ── */}
            <div className="mb-8">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-2xs tracking-widest uppercase text-gold mb-2 font-medium">Order</p>
                  <h1
                    className="font-display font-light text-snow"
                    style={{ fontSize: "clamp(1.5rem,4vw,2.2rem)" }}
                  >
                    #{order.id.slice(0, 8).toUpperCase()}
                  </h1>
                  <p className="text-mist text-sm mt-1">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      weekday: "long", day: "numeric", month: "long", year: "numeric",
                    })}
                  </p>
                </div>
                <span
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border ${STATUS_PILL[order.status]}`}
                >
                  {STATUS_LABEL[order.status]}
                </span>
              </div>
            </div>

            {/* ── Line items ── */}
            <section
              className="rounded-2xl border border-iron overflow-hidden mb-6"
              style={{ background: "rgba(16,16,18,.9)" }}
            >
              <div className="px-5 py-3.5 border-b border-iron">
                <p className="text-xs font-semibold text-snow uppercase tracking-wider">Items</p>
              </div>
              <div className="divide-y divide-iron/50">
                {order.items.map((item) => {
                  const img = item.product.images[0];
                  return (
                    <div key={item.id} className="flex gap-4 px-5 py-4">
                      {/* Thumbnail */}
                      <Link href={`/product/${item.product.slug}`} className="relative w-14 h-18 rounded-8 overflow-hidden bg-charcoal flex-shrink-0 block" style={{ height: "4.5rem" }}>
                        {img?.url ? (
                          <Image
                            src={img.url} alt={img.alt ?? item.product.name}
                            fill className="object-cover" sizes="56px" unoptimized
                          />
                        ) : (
                          <div className="absolute inset-0 bg-graphite" />
                        )}
                      </Link>

                      {/* Details */}
                      <div className="flex-1 min-w-0 flex items-center justify-between gap-4">
                        <div>
                          <Link
                            href={`/product/${item.product.slug}`}
                            className="text-snow text-sm font-medium leading-snug hover:text-gold transition-colors line-clamp-2"
                          >
                            {item.product.name}
                          </Link>
                          <p className="text-mist text-xs mt-1">Qty: {item.qty}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-snow text-sm font-semibold">
                            {formatMoney(item.unitPriceCents * item.qty, order.currency)}
                          </p>
                          <p className="text-frost text-2xs mt-0.5">
                            {formatMoney(item.unitPriceCents, order.currency)} each
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Totals */}
              <div className="px-5 py-4 border-t border-iron space-y-2" style={{ background: "rgba(10,10,12,.6)" }}>
                <div className="flex justify-between text-sm text-mist">
                  <span>Subtotal</span>
                  <span>{formatMoney(order.subtotalCents, order.currency)}</span>
                </div>
                <div className="flex justify-between text-base font-semibold text-snow border-t border-iron pt-2 mt-1">
                  <span>Total</span>
                  <span>{formatMoney(order.totalCents, order.currency)}</span>
                </div>
              </div>
            </section>

            {/* ── Shipping address ── */}
            {order.shipping && (
              <section
                className="rounded-2xl border border-iron overflow-hidden mb-6"
                style={{ background: "rgba(16,16,18,.9)" }}
              >
                <div className="px-5 py-3.5 border-b border-iron">
                  <p className="text-xs font-semibold text-snow uppercase tracking-wider">Ship to</p>
                </div>
                <div className="px-5 py-4 text-sm text-mist leading-relaxed space-y-0.5">
                  <p className="text-snow font-medium">{order.shipping.name}</p>
                  <p>{order.shipping.addressLine1}</p>
                  <p>{order.shipping.city}, {order.shipping.state} — {order.shipping.pinCode}</p>
                  <p className="text-frost text-xs mt-1">{order.shipping.phone}</p>
                </div>
              </section>
            )}

            {/* ── Payment ref ── */}
            {order.paymentRef && (
              <p className="text-2xs text-frost">
                Payment ref: <span className="font-mono">{order.paymentRef}</span>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
