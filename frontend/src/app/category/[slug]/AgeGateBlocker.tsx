"use client";

import AgeGate from "@/components/AgeGate";

/**
 * Full-page blocker rendered by AgeGateWrapper (server component) when the
 * consent cookie is absent. After the user accepts, reload so the server can
 * re-render with the cookie present and serve the NSFW content.
 */
export default function AgeGateBlocker() {
  return (
    <div className="fixed inset-0 bg-night z-[200]">
      <AgeGate onVerified={() => window.location.reload()} />
    </div>
  );
}
