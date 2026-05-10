"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";

interface Props {
  children: React.ReactNode;
  className?: string;
  /**
   * Maximum tilt angle in degrees.  6–10 is natural; anything above 12 feels
   * cheap.  Defaults to 7.
   */
  intensity?: number;
  /**
   * How far (in px) the card lifts toward the viewer on hover.
   * Defaults to 28.
   */
  liftZ?: number;
}

const SPRING_TILT = { stiffness: 220, damping: 24 } as const;
const SPRING_LIFT = { stiffness: 180, damping: 20 } as const;

/**
 * Wraps any card with a mouse-tracking CSS 3D tilt effect.
 *
 * Mouse position within the card is normalised to [−0.5, +0.5] on each axis,
 * then mapped to rotateX / rotateY.  All animation runs on motion values —
 * zero React re-renders per frame.
 *
 * The outer div owns the `perspective` context; the inner motion.div carries
 * the transforms.  Children are completely untouched.
 *
 * Usage:
 *   <TiltCard>
 *     <ProductCard product={product} />
 *   </TiltCard>
 */
export default function TiltCard({
  children,
  className,
  intensity = 7,
  liftZ = 28,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  // Raw (un-sprung) normalised cursor position within the card
  const rawX = useMotionValue(0); // −0.5 … +0.5 (left → right)
  const rawY = useMotionValue(0); // −0.5 … +0.5 (top → bottom)

  // Tilt: rotateY for left/right lean, rotateX for top/bottom lean
  const rotateY = useSpring(
    useTransform(rawX, [-0.5, 0.5], [-intensity, intensity]),
    SPRING_TILT,
  );
  const rotateX = useSpring(
    useTransform(rawY, [-0.5, 0.5], [intensity, -intensity]),
    SPRING_TILT,
  );

  // Z-lift: card floats toward the viewer when hovered
  const rawLift = useMotionValue(0);
  const translateZ = useSpring(rawLift, SPRING_LIFT);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseEnter = () => {
    setHovered(true);
    rawLift.set(liftZ);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
    rawLift.set(0);
  };

  return (
    <div
      ref={ref}
      className={className}
      style={{ perspective: "900px", perspectiveOrigin: "50% 50%" }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          translateZ,
          willChange: "transform",
          // Subtle gold edge glow that sharpens when hovered — purely visual
          filter: hovered
            ? "drop-shadow(0 8px 32px rgba(201,168,76,0.22))"
            : "drop-shadow(0 2px 8px rgba(0,0,0,0.35))",
          transition: "filter 0.4s ease",
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
