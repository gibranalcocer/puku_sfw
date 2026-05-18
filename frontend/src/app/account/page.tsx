"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getMyOrders, formatMoney, type Order } from "@/lib/api";
import { logger } from "@/lib/logger";

const STATUS_PILL: Record<Order["status"], string> = {
  PENDING:   "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  PAID:      "text-ok      border-ok/30            bg-ok/10",
  FULFILLED: "text-blue-400 border-blue-500/30    bg-blue-500/10",
  CANCELLED: "text-red-400  border-red-500/30     bg-red-500/10",
  REFUNDED:  "text-mist     border-iron            bg-graphite",
};

export default function AccountPage() {
  const { user, accessToken, isLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders]         = useState<Order[]>([]);
  const [ordersLoading, setLoading] = useState(false);
  const [error, setError]           = useState<string | null>(null);

  // Auth guard — redirect to homepage if not signed in
  useEffect(() => {
    if (!isLoading && !user) {
      logger.debug("account", "unauthenticated-redirect");
      router.replace("/");
    }
  }, [user, isLoading, router]);

  // Fetch order history once we have an access token
  useEffect(() => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    getMyOrders(accessToken)
      .then((data) => {
        logger.debug("account", "orders-loaded", { count: data.items.length });
        setOrders(data.items);
      })
      .catch((err) => {
        logger.error("account", "orders-error", { err: String(err) });
        setError("Couldn't load your orders — please try again.");
      })
      .finally(() => setLoading(false));
  }, [accessToken]);

  // Show nothing while auth resolves or redirect is pending
  if (isLoading || (!user && !isLoading)) return null;

  return (
    <div className="min-h-screen bg-night pt-28 pb-24 px-6">
      <div className="max-w-3xl mx-auto">

        {/* ── Profile banner ── */}
        <div className="mb-10 pb-8 border-b border-iron">
          <p className="text-2xs tracking-widest uppercase text-gold mb-3 font-medium">Account</p>
          <h1 className="font-display font-light text-snow mb-2" style={{ fontSize: "clamp(2rem,5vw,3rem)" }}>
            {user.name ?? "Welcome back"}
          </h1>
          {user.email && <p className="text-mist text-sm">{user.email}</p>}
        </div>

        {/* ── Order history ── */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-snow font-semibold text-lg">Order history</h2>
            {orders.length > 0 && (
              <span className="text-2xs text-mist">{orders.length} order{orders.length !== 1 ? "s" : ""}</span>
            )}
          </div>

          {/* Loading skeleton */}
          {ordersLoading && (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-[68px] rounded-16 bg-charcoal border border-iron animate-pulse" />
              ))}
            </div>
          )}

          {/* Error */}
          {error && !ordersLoading && (
            <div className="py-10 text-center rounded-2xl border border-iron/50">
              <p className="text-mist text-sm">{error}</p>
              <button
                onClick={() => {
                  if (accessToken) {
                    setLoading(true);
                    setError(null);
                    getMyOrders(accessToken)
                      .then((d) => setOrders(d.items))
                      .catch(() => setError("Couldn't load your orders — please try again."))
                      .finally(() => setLoading(false));
                  }
                }}
                className="mt-3 text-xs text-gold hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty */}
          {!ordersLoading && !error && orders.length === 0 && (
            <div className="py-16 text-center rounded-2xl border border-iron">
              <p className="text-mist text-sm mb-4">No orders yet</p>
              <Link href="/" className="text-xs text-gold hover:underline">
                Start browsing
              </Link>
            </div>
          )}

          {/* Order rows */}
          {!ordersLoading && orders.length > 0 && (
            <div className="flex flex-col gap-2.5">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/order/${order.id}`}
                  className="flex items-center justify-between px-5 py-4 rounded-16 border border-iron hover:border-gold/30 bg-charcoal hover:bg-graphite transition-all duration-200 group"
                >
                  {/* Left: ID + date */}
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-snow text-sm font-mono font-medium tracking-wide">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className="text-mist text-xs">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </span>
                    <span className="text-frost text-2xs">
                      {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {/* Right: status + total + chevron */}
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <span className={`px-2.5 py-1 rounded-full text-2xs font-medium border ${STATUS_PILL[order.status]}`}>
                      {order.status.charAt(0) + order.status.slice(1).toLowerCase()}
                    </span>
                    <span className="text-snow font-semibold text-sm">
                      {formatMoney(order.totalCents, order.currency)}
                    </span>
                    <svg
                      width="13" height="13" viewBox="0 0 24 24"
                      fill="none" stroke="currentColor" strokeWidth="2"
                      className="text-frost group-hover:text-gold transition-colors duration-200"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
