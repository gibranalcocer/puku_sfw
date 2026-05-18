"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminCustomer, getCustomers, toArray } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { logger } from "@/lib/logger";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [search, setSearch]       = useState("");

  useEffect(() => {
    logger.debug("customers", "fetching customers");
    getCustomers()
      .then(toArray)
      .then((c) => { setCustomers(c); logger.debug("customers", "loaded", { count: c.length }); })
      .catch((e) => { setError(String(e)); logger.error("customers", "fetch failed", { err: String(e) }); })
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.name ?? "").toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q),
    );
  }, [customers, search]);

  return (
    <div className="px-6 py-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-snow">Customers</h1>
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); logger.debug("customers", "search", { q: e.target.value }); }}
          placeholder="Search name or email…"
          className="w-64 rounded-8 border border-iron bg-graphite px-3 py-2 text-sm text-snow placeholder:text-frost
                     focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/30 transition-colors"
        />
      </div>

      <div className="rounded-12 border border-iron bg-charcoal shadow-card overflow-hidden">
        {loading && <div className="px-5 py-8 text-center text-sm text-mist">Loading…</div>}

        {error && !loading && (
          <div className="px-5 py-8 text-center text-sm text-mist">
            Customers endpoint not yet implemented — check back when backend is wired.
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-mist">
            {search ? "No customers match your search." : "No customers yet."}
          </div>
        )}

        {!loading && !error && visible.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-iron text-xs uppercase tracking-wider text-mist">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((c) => (
                  <tr key={c.userId} className="border-b border-iron/50 hover:bg-graphite/40 transition-colors">
                    <td className="px-5 py-3 font-medium text-snow">
                      {c.name ?? <span className="text-frost italic">Anonymous</span>}
                    </td>
                    <td className="px-5 py-3 text-silk">{c.email ?? "—"}</td>
                    <td className="px-5 py-3 text-silk">{c.phone ?? "—"}</td>
                    <td className="px-5 py-3 text-mist text-xs">{formatDate(c.createdAt)}</td>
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
