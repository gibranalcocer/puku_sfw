"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

interface Props { tagline?: string }

const VIDEO_URL =
  process.env.NEXT_PUBLIC_HERO_VIDEO_URL ||
  "/videos/hero.mp4";

const POSTER =
  "https://images.unsplash.com/photo-1557672172-298e090bd0f1?auto=format&fit=crop&w=2400&q=85";

const ease = [0.22, 0.61, 0.36, 1] as const;

export default function VideoHero({ tagline }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    // Local files load so fast that canplay fires before the listener
    // is attached. Check readyState synchronously on mount.
    if (v.readyState >= 3) {
      setLoaded(true);
    }

    v.play().catch(() => {});
    const onCanPlay = () => setLoaded(true);
    v.addEventListener("canplay", onCanPlay);
    return () => v.removeEventListener("canplay", onCanPlay);
  }, []);

  return (
    <section className="relative w-full overflow-hidden" style={{ height: "100dvh", minHeight: 640 }}>

      {/* Video */}
      <video
        ref={videoRef}
        autoPlay muted loop playsInline
        poster={POSTER}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ opacity: loaded ? 1 : 0, transition: "opacity 1.2s ease" }}
        aria-hidden
      >
        <source src={VIDEO_URL} type="video/mp4" />
      </video>
      {/* Poster fallback while video loads */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${POSTER})`, opacity: loaded ? 0 : 1, transition: "opacity 1.2s ease" }}
        aria-hidden
      />

      {/* Layered scrim — strong at bottom for text legibility, subtle at top */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "linear-gradient(180deg, rgba(8,8,9,.3) 0%, rgba(8,8,9,.15) 30%, rgba(8,8,9,.55) 65%, rgba(8,8,9,.97) 100%)"
      }} />

      {/* Subtle gold radial */}
      <div className="absolute inset-0 pointer-events-none animate-glow-pulse" style={{
        background: "radial-gradient(ellipse 60% 50% at 50% 60%, rgba(201,168,76,.07) 0%, transparent 70%)"
      }} />

      {/* Gold shimmer line at the very bottom */}
      <div
        className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
        style={{ background: "linear-gradient(90deg, transparent, rgba(201,168,76,.4), transparent)" }}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-end h-full pb-20 px-6 text-center max-w-5xl mx-auto">

        <motion.p
          className="label mb-5"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0, letterSpacing: "0.2em" }}
          transition={{ duration: .6, delay: .2, ease }}
        >
          Puku Prints
        </motion.p>

        <motion.h1
          className="text-display font-display font-light text-snow mb-6"
          style={{ fontSize: "clamp(3.5rem, 10vw, 8rem)" }}
        >
          <motion.span
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: .35, ease }}
          >
            Art without
          </motion.span>
          <br />
          <motion.span
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: .55, ease }}
            style={{ color: "#c9a84c" }}
          >
            limits.
          </motion.span>
        </motion.h1>

        <motion.p
          className="text-silk text-lg max-w-sm leading-relaxed mb-10"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .7, delay: .6, ease }}
        >
          {tagline || "Two collections. One studio. Archival quality."}
        </motion.p>

        <motion.div
          className="flex justify-center"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: .5, delay: 1.0, ease: [0.22, 0.61, 0.36, 1] }}
        >
          <Link
            href="/collections"
            className="btn-gold-shimmer inline-flex items-center gap-2 rounded-full px-10 py-4 text-sm font-semibold text-night transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
            style={{ background: "linear-gradient(135deg,#c9a84c,#a07830)", boxShadow: "0 8px 32px -8px rgba(201,168,76,.55)" }}
          >
            Shop
          </Link>
        </motion.div>
      </div>

      {/* Scroll cue */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: .8 }}
      >
        <span className="text-3xs tracking-[0.3em] uppercase text-snow/70">Scroll</span>
        <div className="w-px h-12 bg-gradient-to-b from-gold/50 to-transparent" />
      </motion.div>
    </section>
  );
}
