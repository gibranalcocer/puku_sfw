"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { logger } from "@/lib/logger";

const ease = [0.22, 0.61, 0.36, 1] as const;

const niches = [
  {
    slug:        "prints",
    label:       "Collection 01",
    name:        "3D\nLine Art",
    tagline:     "Gallery-quality archival 3D line art for discerning walls.",
    cta:         "Explore Collection",
    image:       "https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=1400&q=85",
    accentColor: "#c9a84c",
    badge:       null,
  },
  {
    slug:        "nsfw",
    label:       "Collection 02",
    name:        "3D\nModels",
    tagline:     "Bold, expressive 3D model prints. Boundary-pushing form.",
    cta:         "Enter Collection",
    image:       "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1400&q=85",
    accentColor: "#9b6bae",
    badge:       null,
  },
];

function NichePanel({ niche, index }: { niche: typeof niches[number]; index: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-15%" });

  return (
    <motion.div
      className="group relative overflow-hidden block"
      style={{ minHeight: "min(90vh, 800px)" }}
      initial="rest"
      whileHover="hover"
      animate="rest"
      onHoverStart={() => logger.debug("NicheShowcase", "panel_hover_start", { slug: niche.slug })}
    >
      <Link ref={ref} href={`/category/${niche.slug}`} className="absolute inset-0 z-10" aria-label={niche.name.replace("\n", " ")} />

      {/* Full-bleed image — scale from 1.08 to 1 when in view */}
      <motion.div
        className="absolute inset-0"
        animate={inView ? { scale: 1 } : { scale: 1.08 }}
        transition={{ duration: 1.4, ease: [0.22, 0.61, 0.36, 1] }}
      >
        <Image
          src={niche.image}
          alt={niche.name.replace("\n", " ")}
          fill
          className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          sizes="(max-width:768px) 100vw, 50vw"
          priority={index === 0}
        />
      </motion.div>

      {/* Permanent dark scrim */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "linear-gradient(160deg, rgba(8,8,9,.15) 0%, rgba(8,8,9,.4) 40%, rgba(8,8,9,.88) 100%)"
      }} />

      {/* Accent glow on hover */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" style={{
        background: `radial-gradient(ellipse 70% 60% at 30% 80%, ${niche.accentColor}22 0%, transparent 70%)`
      }} />

      {/* Gold border reveal on hover */}
      <div className="absolute inset-0 rounded-none border border-transparent group-hover:border-white/10 transition-colors duration-700 pointer-events-none" />

      {/* Shimmer sweep on hover */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "linear-gradient(105deg, transparent 40%, rgba(255,255,255,.04) 50%, transparent 60%)",
          backgroundSize: "200% 100%",
        }}
        variants={{
          rest:  { backgroundPosition: "-200% center" },
          hover: { backgroundPosition: "200% center", transition: { duration: 0.8, ease: "easeInOut" } },
        }}
      />

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end p-10 md:p-14 pointer-events-none">

        {/* Top badges */}
        <div className="absolute top-8 left-10 md:left-14 flex items-center gap-3">
          <span className="label" style={{ color: niche.accentColor }}>{niche.label}</span>
          {niche.badge && (
            <span className="text-2xs font-bold tracking-widest uppercase px-2.5 py-1 rounded-full"
              style={{ background: `${niche.accentColor}22`, color: niche.accentColor, border: `1px solid ${niche.accentColor}44` }}
            >
              {niche.badge}
            </span>
          )}
        </div>

        <motion.div
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
          transition={{ duration: .8, delay: index * .15, ease }}
        >
          <h2 className="text-display font-display font-light text-snow mb-4 whitespace-pre-line"
            style={{ fontSize: "clamp(2.8rem,5vw,5.5rem)" }}
          >
            {niche.name}
          </h2>
          <p className="text-silk text-base leading-relaxed max-w-sm mb-8">{niche.tagline}</p>

          <span
            className="inline-flex items-center gap-3 text-sm font-semibold transition-all duration-300 group-hover:gap-5"
            style={{ color: niche.accentColor }}
          >
            {niche.cta}
            {/* Arrow line — spring-animated width on hover */}
            <motion.span
              className="h-px bg-current"
              style={{ display: "inline-block" }}
              variants={{
                rest:  { width: "2rem" },
                hover: { width: "3rem", transition: { type: "spring", stiffness: 300, damping: 22 } },
              }}
            />
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function NicheShowcase() {
  return (
    <section className="bg-night">
      <div className="max-w-7xl mx-auto px-6 pt-24 pb-6 text-center">
        <Reveal>
          <p className="label mb-3">Two Worlds</p>
          <h2 className="text-display font-display font-light text-snow"
            style={{ fontSize: "clamp(2.2rem,5vw,4rem)" }}
          >
            Choose your collection
          </h2>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        {niches.map((n, i) => <NichePanel key={n.slug} niche={n} index={i} />)}
      </div>
    </section>
  );
}

// Reveal inline import (avoid circular dep)
function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  return (
    <div ref={ref} className={className} style={{
      opacity: inView ? 1 : 0,
      transform: inView ? "translateY(0)" : "translateY(24px)",
      transition: "opacity .7s cubic-bezier(.22,.61,.36,1), transform .7s cubic-bezier(.22,.61,.36,1)",
    }}>
      {children}
    </div>
  );
}
