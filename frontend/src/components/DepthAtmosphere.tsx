"use client";

import {
  motion,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "framer-motion";

interface Props {
  scrollY: MotionValue<number>;
  scrollYProgress: MotionValue<number>;
}

/**
 * Fixed atmospheric overlays that give the page a physical "vault" quality.
 * Two layers:
 *  1. Radial vignette — softens the screen edges; intensifies with scroll speed
 *     to create a motion-blur / tunnel-rush sensation.
 *  2. Perspective floor grid — a gold-tinted vanishing-point grid pinned to
 *     the viewport bottom, bleeding only 30 vh upward. Registers that you are
 *     moving through a three-dimensional space.
 */
export default function DepthAtmosphere({ scrollY, scrollYProgress }: Props) {
  // ── Velocity-driven vignette ──────────────────────────────────────────────
  const velocity = useVelocity(scrollY);

  // Opacity rises from 0.22 (idle) toward 0.72 (fast scroll)
  const rawVig = useTransform(
    velocity,
    [-6000, -1500, 0, 1500, 6000],
    [0.72, 0.48, 0.22, 0.48, 0.72],
  );
  const vigOpacity = useSpring(rawVig, { stiffness: 140, damping: 28 });

  // Subtle radial scale pulse: vignette "tightens" at speed
  const rawVigScale = useTransform(
    velocity,
    [-6000, 0, 6000],
    [1.08, 1.0, 1.08],
  );
  const vigScale = useSpring(rawVigScale, { stiffness: 120, damping: 30 });

  // ── Floor-grid parallax ───────────────────────────────────────────────────
  // The grid drifts upward slightly as you scroll, reinforcing the "fly-through" read.
  const gridY = useTransform(scrollYProgress, [0, 1], ["0%", "-22%"]);
  const gridOpacity = useTransform(
    scrollYProgress,
    [0, 0.05, 0.92, 1],
    [0, 0.055, 0.055, 0],
  );

  return (
    <>
      {/* ── 1. Radial vignette ──────────────────────────────────────────── */}
      <motion.div
        aria-hidden
        className="fixed inset-0 pointer-events-none select-none"
        style={{
          zIndex: 35,
          opacity: vigOpacity,
          scale: vigScale,
          background:
            "radial-gradient(ellipse 92% 92% at 50% 50%, transparent 38%, rgba(0,0,0,0.96) 100%)",
        }}
      />

      {/* ── 2. Perspective floor grid ────────────────────────────────────── */}
      <motion.div
        aria-hidden
        className="fixed bottom-0 inset-x-0 pointer-events-none select-none overflow-hidden"
        style={{
          zIndex: 0,
          height: "30vh",
          opacity: gridOpacity,
          y: gridY,
        }}
      >
        {/* The inner div carries the CSS perspective so FM's y on the outer
            doesn't fight a transform already set by CSS. */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `
              linear-gradient(rgba(201,168,76,0.55) 1px, transparent 1px),
              linear-gradient(90deg, rgba(201,168,76,0.55) 1px, transparent 1px)
            `,
            backgroundSize: "72px 72px",
            WebkitMaskImage:
              "linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 100%)",
            maskImage:
              "linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 100%)",
            transform: "perspective(380px) rotateX(48deg) scaleX(1.6)",
            transformOrigin: "bottom center",
          }}
        />
      </motion.div>
    </>
  );
}
