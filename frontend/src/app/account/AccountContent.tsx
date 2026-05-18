"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { authedGet, formatMoney, type Order, type OrderStatus } from "@/lib/api";
import { logger } from "@/lib/logger";

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FULFILLED: "Fulfilled",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const STATUS_COLOR: Record<OrderStatus, string> = {
  PENDING: "#808090",
  PAID: "#4aae7a",
  FULFILLED: "#c9a84c",
  CANCELLED: "#4a4a58",
  REFUNDED: "#4a4a58",
};

function OrderCard({ order }: { order: Order }) {
  const firstItem = order.items[0];
  const itemCount = order.items.reduce((s, i) => s + i.qty, 0);
  const date = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div
      className="rounded-rad-lg p-6"
      style={{ background: "#101012", border: "1px solid #28282e" }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <p className="text-snow text-sm font-medium mb-1">
            {itemCount} {itemCount === 1 ? "item" : "items"}
            {firstItem && (
              <span className="text-mist font-normal">
                {" "}— {firstItem.product.name}
                {order.items.length > 1 && ` +${order.items.length - 1} more`}
              </span>
            )}
          </p>
          <p className="text-frost text-xs font-mono">{date} · #{order.id.slice(0, 8)}</p>
        </div>
        <span
          className="text-[0.7rem] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full shrink-0"
          style={{
            color: STATUS_COLOR[order.status],
            background: `${STATUS_COLOR[order.status]}18`,
            border: `1px solid ${STATUS_COLOR[order.status]}30`,
          }}
        >
          {STATUS_LABEL[order.status]}
        </span>
      </div>

      {/* Items */}
      <div className="space-y-2 mb-4">
        {order.items.map((item) => (
          <div key={item.id} className="flex justify-between text-xs text-mist">
            <span className="truncate max-w-[70%]">
              {item.product.name} × {item.qty}
            </span>
            <span>{formatMoney(item.unitPriceCents * item.qty, order.currency)}</span>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="flex justify-between items-center pt-4 border-t border-iron">
        <p className="text-mist text-xs uppercase tracking-wider">Total</p>
        <p className="text-snow text-sm font-semibold">
          {formatMoney(order.totalCents, order.currency)}
        </p>
      </div>
    </div>
  );
}

export default function AccountContent() {
  const { user, accessToken, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    logger.debug("account", "fetching orders");
    authedGet<{ items: Order[] }>("/v1/storefront/orders/me", accessToken)
      .then(({ items }) => {
        logger.debug("account", "orders-loaded", { count: items.length });
        setOrders(items);
      })
      .catch((err) => {
        logger.error("account", "orders-fetch-error", { message: err.message });
        setFetchError("Could not load orders.");
      });
  }, [accessToken]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-night flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-iron border-t-gold rounded-full animate-spin" />
      </div>
    );
  }

  if (!accessToken || !user) {
    return (
      <div className="min-h-screen bg-night pt-32 pb-24 px-6">
        <div className="max-w-md mx-auto text-center">
          <h1 className="font-display text-3xl font-light text-snow mb-4">Sign in to continue</h1>
          <p className="text-mist text-sm mb-8">
            View your orders and account details after signing in.
          </p>
          <Link
            href="/"
            className="inline-block px-8 py-3.5 rounded-full text-sm font-semibold text-night"
            style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
          >
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-night pt-28 pb-28 px-6">
      <div className="max-w-2xl mx-auto">

        {/* Profile header */}
        <div className="mb-12">
          <p className="label text-gold mb-2">My account</p>
          <h1 className="font-display text-[2.2rem] font-light tracking-tightest text-snow mb-1">
            {user.name ?? "Welcome back"}
          </h1>
          {user.email && (
            <p className="text-mist text-sm">{user.email}</p>
          )}
        </div>

        {/* Orders section */}
        <div>
          <p className="text-silk text-sm font-medium mb-6 pb-4 border-b border-iron">
            Order history
          </p>

          {fetchError && (
            <p className="text-red-400 text-sm mb-6">{fetchError}</p>
          )}

          {orders === null && !fetchError && (
            <div className="flex justify-center py-16">
              <div className="w-5 h-5 border-2 border-iron border-t-gold rounded-full animate-spin" />
            </div>
          )}

          {orders !== null && orders.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-mist text-sm mb-6">No orders yet.</p>
              <Link
                href="/"
                className="inline-block px-7 py-3 rounded-full text-sm font-semibold text-night"
                style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
              >
                Start shopping
              </Link>
            </div>
          )}

          {orders !== null && orders.length > 0 && (
            <div className="space-y-4">
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
