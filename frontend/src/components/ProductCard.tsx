"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ProductListItem } from "@/lib/api";
import { formatMoney } from "@/lib/api";
import { logger } from "@/lib/logger";

interface Props { product: ProductListItem }

const borderVariants = {
  rest:  { scaleX: 0, originX: 0 },
  hover: { scaleX: 1, originX: 0, transition: { duration: 0.35, ease: [0.22, 0.61, 0.36, 1] } },
};

export default function ProductCard({ product }: Props) {
  const img = product.images[0];
  const hasDiscount = product.compareAtCents != null && product.compareAtCents > product.priceCents;
  const tags = (product as any).attributes?.tags as string[] | undefined;
  const isNew = tags?.includes("new");
  const isLimited = tags?.includes("limited");

  return (
    <motion.div
      className="group block"
      initial="rest"
      whileHover="hover"
      animate="rest"
      onHoverStart={() => logger.debug("ProductCard", "hover_start", { slug: product.slug })}
    >
      <Link href={`/product/${product.slug}`} className="block">
        {/* Image container */}
        <div className="relative overflow-hidden rounded-16 bg-charcoal mb-4" style={{ aspectRatio: "3/4" }}>
          {img?.url ? (
            <Image
              src={img.url} alt={img.alt ?? product.name} fill
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            />
          ) : (
            <div className="absolute inset-0 bg-graphite" />
          )}

          {/* Gold overlay — subtle opacity shift on hover */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{ background: "rgba(201,168,76,1)" }}
            variants={{ rest: { opacity: 0 }, hover: { opacity: 0.08, transition: { duration: 0.4 } } }}
          />

          {/* Existing dark overlay */}
          <div className="absolute inset-0 bg-night/30 opacity-0 group-hover:opacity-100 transition-opacity duration-400" />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {isLimited && (
              <span className="px-2.5 py-1 rounded-full text-2xs font-bold tracking-wide uppercase bg-gold text-night">
                Limited
              </span>
            )}
            {isNew && !isLimited && (
              <span className="px-2.5 py-1 rounded-full text-2xs font-bold tracking-wide uppercase"
                style={{ background: "rgba(8,8,9,.75)", color: "#c9a84c", border: "1px solid rgba(201,168,76,.4)", backdropFilter: "blur(8px)" }}
              >
                New
              </span>
            )}
            {hasDiscount && (
              <span className="px-2.5 py-1 rounded-full text-2xs font-bold tracking-wide uppercase bg-gold/90 text-night">
                Sale
              </span>
            )}
          </div>

          {product.inventory === 0 && (
            <div className="absolute bottom-3 inset-x-3 py-2 rounded-12 text-center text-xs font-medium text-mist"
              style={{ background: "rgba(8,8,9,.8)", backdropFilter: "blur(8px)" }}
            >
              Sold out
            </div>
          )}
        </div>

        {/* Text */}
        <div className="space-y-1">
          {product.category && (
            <p className="text-2xs tracking-wider uppercase text-mist">{product.category.name}</p>
          )}
          <h3 className="text-snow text-sm font-medium leading-snug group-hover:text-gold transition-colors duration-300">
            {product.name}
          </h3>
          <div className="flex items-baseline gap-2 pt-0.5">
            <span className="text-snow text-sm font-semibold">
              {formatMoney(product.priceCents, product.currency)}
            </span>
            {hasDiscount && (
              <span className="text-mist text-xs line-through">
                {formatMoney(product.compareAtCents!, product.currency)}
              </span>
            )}
          </div>
        </div>

        {/* Gold bottom border — reveals on hover via scaleX */}
        <motion.div
          className="mt-2 h-px w-full"
          style={{ background: "#c9a84c", transformOrigin: "left" }}
          variants={borderVariants}
        />
      </Link>
    </motion.div>
  );
}
