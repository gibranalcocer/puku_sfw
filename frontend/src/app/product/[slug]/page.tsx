import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getProduct, formatMoney } from "@/lib/api";
import Reveal from "@/components/Reveal";
import AddToCartButton from "@/components/AddToCartButton";
import { logger } from "@/lib/logger";

export const revalidate = 30;

interface Props {
  params: { slug: string };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct(params.slug).catch(() => null);
  if (!product) notFound();

  logger.debug("product", "page-render", { slug: params.slug });

  const img = product.images[0];
  const hasDiscount =
    product.compareAtCents != null && product.compareAtCents > product.priceCents;

  return (
    <div className="min-h-screen bg-night pt-28 pb-28 px-6">
      <div className="max-w-6xl mx-auto">

        {/* Back button */}
        <div className="mb-6">
          <Link
            href={product.category ? `/category/${product.category.slug}` : "/collections"}
            className="inline-flex items-center gap-2 text-xs font-medium text-mist hover:text-gold transition-colors duration-200 group"
          >
            <span className="inline-block transition-transform duration-200 group-hover:-translate-x-1">←</span>
            Back
          </Link>
        </div>

        {/* Breadcrumb */}
        {product.category && (
          <Reveal className="mb-10">
            <Link
              href={`/category/${product.category.slug}`}
              className="inline-flex items-center gap-2 text-xs tracking-wider uppercase text-mist hover:text-gold transition-colors duration-200"
            >
              <span className="w-6 h-px bg-current" />
              {product.category.name}
            </Link>
          </Reveal>
        )}

        <div className="grid md:grid-cols-2 gap-12 lg:gap-20 items-start">
          {/* ── Image ──────────────────────────────────────────────── */}
          <Reveal>
            <div className="relative overflow-hidden rounded-2xl bg-charcoal" style={{ aspectRatio: "4/5" }}>
              {img ? (
                <Image
                  src={img.url}
                  alt={img.alt ?? product.name}
                  fill
                  className="object-cover transition-transform duration-700 hover:scale-105"
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              ) : (
                <div className="absolute inset-0 bg-graphite" />
              )}

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {hasDiscount && (
                  <span className="px-3 py-1 rounded-full text-2xs font-bold uppercase bg-gold text-night">Sale</span>
                )}
                {product.inventory === 0 && (
                  <span className="px-3 py-1 rounded-full text-2xs font-bold uppercase text-mist"
                    style={{ background: "rgba(8,8,9,.8)", backdropFilter: "blur(8px)" }}>
                    Sold out
                  </span>
                )}
              </div>
            </div>
          </Reveal>

          {/* ── Details ────────────────────────────────────────────── */}
          <Reveal delay={100}>
            <div className="flex flex-col gap-7">
              <div>
                <h1 className="font-display font-light text-snow leading-tight mb-4"
                  style={{ fontSize: "clamp(2rem,5vw,3.5rem)" }}
                >
                  {product.name}
                </h1>

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-semibold text-snow">
                    {formatMoney(product.priceCents, product.currency)}
                  </span>
                  {hasDiscount && (
                    <span className="text-mist text-base line-through">
                      {formatMoney(product.compareAtCents!, product.currency)}
                    </span>
                  )}
                </div>
              </div>

              {product.description && (
                <p className="text-mist text-sm leading-relaxed border-t border-iron pt-6">
                  {product.description}
                </p>
              )}

              {/* Add to cart */}
              <div className="pt-2">
                <AddToCartButton product={product} />
              </div>

              {/* Trust signals */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                {[
                  { val: "300gsm", label: "Cotton rag" },
                  { val: "UV+",    label: "Archival inks" },
                  { val: "50+",    label: "Countries" },
                ].map(({ val, label }) => (
                  <div key={label} className="rounded-xl p-3 text-center bg-charcoal border border-iron">
                    <p className="font-display font-light text-gold text-lg leading-none mb-1">{val}</p>
                    <p className="text-2xs tracking-wider uppercase text-mist">{label}</p>
                  </div>
                ))}
              </div>

              <p className="text-2xs text-frost text-center">
                Custom sizes available · Contact studio for bulk orders
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
