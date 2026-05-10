"use client";

import { createContext, useContext } from "react";
import { useScroll, type MotionValue } from "framer-motion";
import DepthAtmosphere from "@/components/DepthAtmosphere";

// ── Scroll context ────────────────────────────────────────────────────────────
// Shared by all ScrollSection / TiltCard children so they read from a single
// scroll source rather than creating N redundant listeners.

interface ScrollCtx {
  scrollY: MotionValue<number>;
  scrollYProgress: MotionValue<number>;
}

const ScrollContext = createContext<ScrollCtx | null>(null);

export function useScrollCanvas(): ScrollCtx {
  const ctx = useContext(ScrollContext);
  if (!ctx) throw new Error("useScrollCanvas must be used inside <ScrollCanvas>");
  return ctx;
}

// ── ScrollCanvas ──────────────────────────────────────────────────────────────
/**
 * Root wrapper for the immersive 3D scroll system.
 *
 * Drop this around the page content in any server component (RSC children are
 * serialised safely through client boundaries):
 *
 *   <ScrollCanvas>
 *     <ScrollSection depth={1} mode="recede"><VideoHero /></ScrollSection>
 *     <ScrollSection depth={0.7}><NicheShowcase /></ScrollSection>
 *   </ScrollCanvas>
 *
 * Provides:
 *  - A single `useScroll` listener shared via context.
 *  - The `DepthAtmosphere` overlays (vignette + floor grid).
 */
export default function ScrollCanvas({ children }: { children: React.ReactNode }) {
  const { scrollY, scrollYProgress } = useScroll();

  return (
    <ScrollContext.Provider value={{ scrollY, scrollYProgress }}>
      {/* Atmospheric overlays: fixed, pointer-events-none, purely visual */}
      <DepthAtmosphere scrollY={scrollY} scrollYProgress={scrollYProgress} />

      {/* Page content — positioned normally in document flow */}
      <div className="relative">{children}</div>
    </ScrollContext.Provider>
  );
}
