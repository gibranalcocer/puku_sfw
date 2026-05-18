"use client";

import { useEffect, useState } from "react";
import { AdminOrder, getOrders, getCustomers, toArray } from "@/lib/api";
import { formatMoney, formatDate, statusColor, truncateId } from "@/lib/format";
import { logger } from "@/lib/logger";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";

export default function DashboardPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    logger.debug("dashboard", "mounting — fetching orders + customers");

    Promise.all([
      getOrders().then(toArray).catch((e) => {
        logger.error("dashboard", "orders fetch failed", { err: String(e) });
        return [] as AdminOrder[];
      }),
      getCustomers().then((res) => toArray(res).length).catch((e) => {
        logger.error("dashboard", "customers fetch failed", { err: String(e) });
        return null;
      }),
    ])
      .then(([o, c]) => {
        setOrders(o);
        setCustomerCount(c);
        logger.debug("dashboard", "data loaded", { orders: o.length });
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const totalRevenue = orders.reduce((s, o) => s + o.totalCents, 0);
  const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
  const recentOrders = [...orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  ).slice(0, 10);

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      <h1 className="text-xl font-semibold text-snow mb-6">Dashboard</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Orders"
          value={loading ? "…" : orders.length}
        />
        <StatCard
          label="Pending Orders"
          value={loading ? "…" : pendingOrders}
        />
        <StatCard
          label="Total Customers"
          value={loading || customerCount === null ? "…" : customerCount}
        />
        <StatCard
          label="Revenue"
          value={loading ? "…" : formatMoney(totalRevenue, "INR")}
        />
      </div>

      {/* Recent orders */}
      <div className="rounded-12 border border-iron bg-charcoal shadow-card">
        <div className="border-b border-iron px-5 py-3">
          <h2 className="text-sm font-semibold text-snow">Recent Orders</h2>
        </div>

        {loading && (
          <div className="px-5 py-8 text-center text-sm text-mist">Loading…</div>
        )}

        {error && !loading && (
          <div className="px-5 py-8 text-center text-sm text-red-400">
            Orders endpoint not yet available — returning when backend is wired.
          </div>
        )}

        {!loading && !error && recentOrders.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-mist">No orders yet.</div>
        )}

        {!loading && recentOrders.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-iron text-xs uppercase tracking-wider text-mist">
                  <th className="px-5 py-3 font-medium">Order ID</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-iron/50 hover:bg-graphite/40 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-mist">
                      #{truncateId(order.id)}
                    </td>
                    <td className="px-5 py-3 text-silk">{formatDate(order.createdAt)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge
                        label={order.status}
                        className={statusColor(order.status)}
                      />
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
    </div>
  );
}
