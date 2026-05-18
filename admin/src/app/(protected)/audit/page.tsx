"use client";

import { useEffect, useState } from "react";
import { AuditLogEntry, getAuditLog, toArray } from "@/lib/api";
import { formatDateTime, truncateId } from "@/lib/format";
import { logger } from "@/lib/logger";

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    logger.debug("audit", "fetching audit log");
    getAuditLog()
      .then(toArray)
      .then((e) => { setEntries(e); logger.debug("audit", "loaded", { count: e.length }); })
      .catch((e) => { setError(String(e)); logger.error("audit", "fetch failed", { err: String(e) }); })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      <h1 className="text-xl font-semibold text-snow mb-6">Audit Log</h1>

      <div className="rounded-12 border border-iron bg-charcoal shadow-card overflow-hidden">
        {loading && <div className="px-5 py-8 text-center text-sm text-mist">Loading…</div>}

        {error && !loading && (
          <div className="px-5 py-8 text-center text-sm text-mist">
            Audit endpoint not yet implemented — check back when backend is wired.
          </div>
        )}

        {!loading && !error && entries.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-mist">No audit entries yet.</div>
        )}

        {!loading && !error && entries.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-iron text-xs uppercase tracking-wider text-mist">
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-5 py-3 font-medium">Actor</th>
                  <th className="px-5 py-3 font-medium">Action</th>
                  <th className="px-5 py-3 font-medium">Target</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-iron/50">
                    <td className="px-5 py-3 text-xs text-mist whitespace-nowrap">
                      {formatDateTime(e.createdAt)}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-silk">
                      {e.actorId ? truncateId(e.actorId) : "system"}
                    </td>
                    <td className="px-5 py-3 text-silk font-medium">{e.action}</td>
                    <td className="px-5 py-3 text-mist text-xs truncate max-w-xs">{e.target}</td>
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
