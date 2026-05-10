"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  children: React.ReactNode;
  /**
   * 0–1 scalar that controls how dramatic the 3D effect is for this section.
   * 0 = flat (no transform), 1 = maximum vault depth.
   */
  depth?: number;
  /**
   * "approach" (default) — section begins deep in Z-space and glides forward
   *   as it enters the viewport.  Use for every section except the hero.
   *
   * "recede" — section sits at z=0 on load and retreats into the background as
   *   the user scrolls away.  Use for the VideoHero so it "falls back" as you
   *   leave it.
   */
  mode?: "approach" | "recede";
  /** Forwarded to the perspective wrapper div. */
  className?: string;
  style?: React.CSSProperties;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const SPRING = { stiffness: 72, damping: 22 } as const;

/** Build motion values for "approach from depth" sections. */
function useApproach(
  ref: React.RefObject<HTMLDivElement | null>,
  depth: number,
): { translateZ: MotionValue<number>; rotateX: MotionValue<number>; opacity: MotionValue<number> } {
  // scrollYProgress = 0 when section top hits viewport bottom (section just
  // about to enter), 1 when section bottom hits viewport top (section exited).
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 92%", "end 8%"],
  });

  // Z: arrive from −depth*130px, settle at 0, then recede to +depth*55px
  const rawZ = useTransform(
    scrollYProgress,
    [0, 0.28, 0.72, 1],
    [-depth * 130, 0, 0, depth * 55],
  );
  const translateZ = useSpring(rawZ, SPRING);

  // Pitch: arrive with a slight forward-lean, settle upright
  const rawRX = useTransform(
    scrollYProgress,
    [0, 0.22, 0.78, 1],
    [depth * 4, 0, 0, -depth * 1.5],
  );
  const rotateX = useSpring(rawRX, SPRING);

  // Opacity: fade in from 0.55 as section enters, fade slightly as it exits
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.18, 0.82, 1],
    [0.55, 1, 1, 0.78],
  );

  return { translateZ, rotateX, opacity };
}

/** Build motion values for "recede into depth" sections (hero). */
function useRecede(
  ref: React.RefObject<HTMLDivElement | null>,
  depth: number,
): { translateZ: MotionValue<number>; rotateX: MotionValue<number>; opacity: MotionValue<number> } {
  // For the hero we care about how far the user has scrolled through it,
  // measured from the moment it tops the viewport to when it leaves.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  // Z: starts at 0, recedes to −depth*100px as section scrolls away
  const rawZ = useTransform(scrollYProgress, [0, 1], [0, -depth * 100]);
  const translateZ = useSpring(rawZ, SPRING);

  // Pitch: tilts slightly back as it recedes
  const rawRX = useTransform(scrollYProgress, [0, 1], [0, depth * 2.5]);
  const rotateX = useSpring(rawRX, SPRING);

  // Opacity: crisp at start, dims toward 0.5 when fully scrolled past
  const opacity = useTransform(scrollYProgress, [0, 0.65, 1], [1, 0.7, 0.5]);

  return { translateZ, rotateX, opacity };
}

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * Non-destructive 3D depth wrapper.  Wrap any existing section with this and
 * it will float/approach/recede in CSS 3D space as the user scrolls.
 *
 * The outer div owns the CSS `perspective` context; the inner motion.div
 * carries the animated transforms.  Neither touches the children's layout.
 *
 * Example:
 *   <ScrollSection depth={0.8}>
 *     <NicheShowcase />          ← untouched, just visually lifted in Z
 *   </ScrollSection>
 */
export default function ScrollSection({
  children,
  depth = 0.5,
  mode = "approach",
  className,
  style,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const { translateZ, rotateX, opacity } =
    mode === "recede"
      ? // eslint-disable-next-line react-hooks/rules-of-hooks
        useRecede(ref, depth)
      : // eslint-disable-next-line react-hooks/rules-of-hooks
        useApproach(ref, depth);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        // position: relative required for Framer Motion's useScroll target
        // to measure scroll offset correctly.
        position: "relative",
        // Establish local perspective context; perspectiveOrigin slightly
        // above centre mimics natural eye-level in a gallery space.
        perspective: "1300px",
        perspectiveOrigin: "50% 38%",
        ...style,
      }}
    >
      <motion.div
        style={{
          translateZ,
          rotateX,
          opacity,
          willChange: "transform, opacity",
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
