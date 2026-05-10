"use client";

import Image from "next/image";
import Link from "next/link";
import { type Category } from "@/lib/api";
import { categoryHref, isExternalSite } from "@/lib/sites";
import { logger } from "@/lib/logger";

interface Props {
  category: Category;
  isNSFW?: boolean;
}

export default function NicheCard({ category, isNSFW = false }: Props) {
  const href = categoryHref(category);
  const external = isExternalSite(category);

  const handleClick = () => {
    logger.debug("niche-card", "click", { slug: category.slug, href });
  };

  return (
    <Link
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={handleClick}
      className="group relative overflow-hidden rounded-rad-lg block"
      style={{ aspectRatio: "3/4" }}
    >
      {/* ── Cover image ─────────────────────────────────────────── */}
      {category.coverImage ? (
        <Image
          src={category.coverImage}
          alt={category.name}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, 50vw"
          priority
        />
      ) : (
        <div className="absolute inset-0 bg-charcoal" />
      )}

      {/* ── Permanent dark gradient ────────────────────────────── */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, rgba(10,10,11,0.95) 0%, rgba(10,10,11,0.5) 50%, rgba(10,10,11,0.15) 100%)",
        }}
      />

      {/* ── Gold hover ring ────────────────────────────────────── */}
      <div
        className="absolute inset-0 rounded-rad-lg border border-transparent group-hover:border-gold/30 transition-colors duration-500 pointer-events-none"
      />

      {/* ── NSFW badge ─────────────────────────────────────────── */}
      {isNSFW && (
        <div
          className="absolute top-4 right-4 px-3 py-1 rounded-full text-[0.65rem] font-semibold tracking-widest uppercase"
          style={{
            background: "rgba(10,10,11,0.7)",
            border: "1px solid rgba(201,168,76,0.4)",
            color: "#c9a84c",
            backdropFilter: "blur(8px)",
          }}
        >
          18+
        </div>
      )}

      {/* ── Text content ───────────────────────────────────────── */}
      <div className="absolute inset-x-0 bottom-0 p-8">
        {category.tagline && (
          <p className="text-[0.7rem] font-semibold tracking-[0.18em] uppercase text-gold mb-2">
            {category.tagline}
          </p>
        )}
        <h2 className="font-display text-[clamp(1.8rem,3.5vw,3rem)] font-light leading-tight tracking-tightest text-snow mb-3">
          {category.name}
        </h2>
        {category.description && (
          <p className="text-[0.88rem] text-mist leading-relaxed line-clamp-2 mb-5">
            {category.description}
          </p>
        )}
        <span
          className="inline-flex items-center gap-2 text-[0.82rem] font-semibold text-snow group-hover:text-gold transition-colors duration-300"
        >
          Explore collection
          <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
        </span>
      </div>
    </Link>
  );
}
