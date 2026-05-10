"use client";

import { useRef, useEffect, useState } from "react";
import { useInView, useMotionValue, animate } from "framer-motion";
import { logger } from "@/lib/logger";

const stats = [
  { value: "300gsm", label: "Cotton rag paper" },
  { value: "50+",    label: "Countries shipped" },
  { value: "100%",   label: "Archival inks" },
  { value: "2",      label: "Exclusive niches" },
  { value: "∞",      label: "Quality guarantee" },
];

/** Returns { numeric: number, suffix: string } when the value has a countable integer prefix,
 *  or null when it should just be displayed as-is (e.g. "300gsm", "∞"). */
function parseCountable(value: string): { numeric: number; suffix: string } | null {
  // "50+" → 50, "+"
  // "100%" → 100, "%"
  // "2" → 2, ""
  const match = value.match(/^(\d+)(.*)$/);
  if (!match) return null;
  return { numeric: parseInt(match[1], 10), suffix: match[2] };
}

function AnimatedStatNumber({ value, delay }: { value: string; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-5%" });
  const countable = parseCountable(value);
  const [displayNumber, setDisplayNumber] = useState(0);
  const motionVal = useMotionValue(0);

  useEffect(() => {
    if (!inView || !countable) return;
    logger.debug("StatsStrip", "count_animation_start", { value, target: countable.numeric });
    const controls = animate(motionVal, countable.numeric, {
      duration: 1.8,
      ease: [0.22, 0.61, 0.36, 1],
      onUpdate: (latest) => setDisplayNumber(Math.round(latest)),
      onComplete: () => logger.debug("StatsStrip", "count_animation_complete", { value }),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  const baseStyle = {
    fontSize: "clamp(3rem,5.5vw,5rem)",
    opacity: inView ? 1 : 0,
    transform: inView ? "translateY(0)" : "translateY(16px)",
    transition: `opacity 0.7s cubic-bezier(0.22,0.61,0.36,1) ${delay}s, transform 0.7s cubic-bezier(0.22,0.61,0.36,1) ${delay}s`,
  };

  if (!countable) {
    return (
      <span ref={ref} className="stat-number" style={baseStyle}>
        {value}
      </span>
    );
  }

  return (
    <span ref={ref} className="stat-number" style={baseStyle}>
      {inView ? `${displayNumber}${countable.suffix}` : `0${countable.suffix}`}
    </span>
  );
}

export default function StatsStrip() {
  return (
    <section className="border-y border-iron bg-night-soft">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 divide-x-0 md:divide-x divide-iron">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="flex flex-col items-center justify-center py-12 px-4 text-center gap-2"
            >
              <AnimatedStatNumber value={s.value} delay={i * 0.1} />
              <span className="text-xs tracking-wider uppercase text-mist">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
