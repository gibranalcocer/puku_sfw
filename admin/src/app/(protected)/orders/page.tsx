"use client";

import { useEffect, useState } from "react";
import { AdminOrder, getOrders, toArray } from "@/lib/api";
import { formatMoney, formatDate, formatDateTime, statusColor, truncateId } from "@/lib/format";
import { logger } from "@/lib/logger";
import { SlideOver } from "@/components/SlideOver";
import { StatusBadge } from "@/components/StatusBadge";

type StatusFilter = "ALL" | "PENDING" | "PAID" | "FULFILLED" | "CANCELLED";

const FILTERS: StatusFilter[] = ["ALL", "PENDING", "PAID", "FULFILLED", "CANCELLED"];

export default function OrdersPage() {
  const [orders, setOrders]         = useState<AdminOrder[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [filter, setFilter]         = useState<StatusFilter>("ALL");
  const [selected, setSelected]     = useState<AdminOrder | null>(null);

  useEffect(() => {
    logger.debug("orders", "fetching orders");
    getOrders()
      .then(toArray)
      .then((o) => { setOrders(o); logger.debug("orders", "loaded", { count: o.length }); })
      .catch((e) => { setError(String(e)); logger.error("orders", "fetch failed", { err: String(e) }); })
      .finally(() => setLoading(false));
  }, []);

  const visible =
    filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  function openDetail(order: AdminOrder) {
    logger.debug("orders", "open detail", { id: order.id });
    setSelected(order);
  }

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      <h1 className="text-xl font-semibold text-snow mb-6">Orders</h1>

      {/* Status filter tabs */}
      <div className="flex gap-1 mb-5 border-b border-iron">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => { setFilter(f); logger.debug("orders", "filter changed", { filter: f }); }}
            className={`px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors border-b-2 -mb-px ${
              filter === f
                ? "border-gold text-gold"
                : "border-transparent text-mist hover:text-snow"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-12 border border-iron bg-charcoal shadow-card overflow-hidden">
        {loading && <div className="px-5 py-8 text-center text-sm text-mist">Loading…</div>}

        {error && !loading && (
          <div className="px-5 py-8 text-center text-sm text-mist">
            Orders endpoint not yet implemented — check back when backend is wired.
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-mist">No orders found.</div>
        )}

        {!loading && !error && visible.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-iron text-xs uppercase tracking-wider text-mist">
                  <th className="px-5 py-3 font-medium">Order ID</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => openDetail(order)}
                    className="border-b border-iron/50 hover:bg-graphite/40 transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-mist">
                      #{truncateId(order.id)}
                    </td>
                    <td className="px-5 py-3 text-silk text-xs">
                      {order.userId ? truncateId(order.userId) : "Guest"}
                    </td>
                    <td className="px-5 py-3 text-silk">{formatDate(order.createdAt)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge label={order.status} className={statusColor(order.status)} />
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-snow">
                      {formatMoney(order.totalCents, order.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order detail slide-over */}
      <SlideOver
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Order #${truncateId(selected.id)}` : "Order"}
        width="max-w-lg"
      >
        {selected && <OrderDetail order={selected} />}
      </SlideOver>
    </div>
  );
}

function OrderDetail({ order }: { order: AdminOrder }) {
  const shipping = order.shipping as Record<string, string | undefined>;

  return (
    <div className="space-y-5 text-sm">
      {/* Full ID */}
      <div>
        <p className="text-xs text-mist mb-1">Full Order ID</p>
        <p className="font-mono text-xs text-silk break-all">{order.id}</p>
      </div>

      {/* Status + dates */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-mist mb-1">Status</p>
          <StatusBadge label={order.status} className={statusColor(order.status)} />
        </div>
        <div>
          <p className="text-xs text-mist mb-1">Placed</p>
          <p className="text-silk">{formatDateTime(order.createdAt)}</p>
        </div>
      </div>

      {/* Payment ref */}
      {order.paymentRef && (
        <div>
          <p className="text-xs text-mist mb-1">Payment Ref</p>
          <p className="font-mono text-xs text-silk">{order.paymentRef}</p>
        </div>
      )}

      {/* Line items */}
      <div>
        <p className="text-xs text-mist mb-2">Line Items</p>
        <div className="rounded-8 border border-iron overflow-hidden">
          {order.items?.length > 0 ? (
            order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between px-4 py-3 border-b border-iron/50 last:border-0">
                <div>
                  <p className="text-snow font-medium">{item.product?.name ?? "Unknown product"}</p>
                  <p className="text-xs text-mist">Qty: {item.qty}</p>
                </div>
                <p className="text-silk">{formatMoney(item.unitPriceCents, order.currency)}</p>
              </div>
            ))
          ) : (
            <p className="px-4 py-3 text-xs text-mist">No line items.</p>
          )}
        </div>
      </div>

      {/* Totals */}
      <div className="rounded-8 border border-iron p-4 space-y-1.5">
        <Row label="Subtotal" value={formatMoney(order.subtotalCents, order.currency)} />
        <Row label="Total"    value={formatMoney(order.totalCents,    order.currency)} bold />
      </div>

      {/* Shipping address */}
      {Object.keys(shipping).length > 0 && (
        <div>
          <p className="text-xs text-mist mb-2">Shipping Address</p>
          <div className="rounded-8 border border-iron p-4 space-y-1">
            {[
              ["Name",    shipping.name],
              ["Line 1",  shipping.line1],
              ["Line 2",  shipping.line2],
              ["City",    shipping.city],
              ["State",   shipping.state],
              ["Postal",  shipping.postal],
              ["Country", shipping.country],
              ["Phone",   shipping.phone],
            ]
              .filter(([, v]) => !!v)
              .map(([l, v]) => <Row key={l} label={l as string} value={v as string} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-xs text-mist">{label}</span>
      <span className={`text-xs ${bold ? "font-semibold text-snow" : "text-silk"}`}>{value}</span>
    </div>
  );
}
