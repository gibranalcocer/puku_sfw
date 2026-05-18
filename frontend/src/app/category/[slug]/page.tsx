import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import AgeGateWrapper from "./AgeGateWrapper";
import { getCategory, getProducts } from "@/lib/api";
import { logger } from "@/lib/logger";

export const revalidate = 60;

interface Props {
  params: { slug: string };
}

const NSFW_SLUGS = new Set(["nsfw", "adult", "nsfw-prints", "adult-prints", "3d-models"]);

async function CategoryContent({ slug }: { slug: string }) {
  const [category, { items: products }] = await Promise.all([
    getCategory(slug).catch(() => null),
    getProducts({ category: slug, limit: 60 }),
  ]);

  if (!category) return notFound();

  logger.debug("category", "page-render", { slug });

  const isNSFW = NSFW_SLUGS.has(category.slug);
  const accent = isNSFW ? "#9b6bae" : "#c9a84c";

  return (
    <>
      {isNSFW && <AgeGateWrapper />}

      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden" style={{ minHeight: "min(60vh, 520px)" }}>

        {/* Back to collections button */}
        <Link
          href="/"
          className="absolute top-6 left-6 z-20 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium text-snow/80 hover:text-snow transition-colors duration-200"
          style={{ background: "rgba(8,8,9,.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(240,240,245,.1)" }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          Collections
        </Link>

        {/* Background image */}
        {category.coverImage && (
          <Image
            src={category.coverImage}
            alt={category.name}
            fill
            className="object-cover"
            priority
          />
        )}

        {/* Scrim */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(160deg, rgba(8,8,9,.3) 0%, rgba(8,8,9,.5) 40%, rgba(8,8,9,.95) 100%)"
        }} />

        {/* Accent glow */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: `radial-gradient(ellipse 60% 50% at 20% 80%, ${accent}18 0%, transparent 60%)`
        }} />

        {/* Content */}
        <div className="relative flex flex-col justify-end h-full pt-36 pb-16 px-6 max-w-5xl mx-auto"
          style={{ minHeight: "min(60vh, 520px)" }}
        >
          {category.tagline && (
            <p className="label mb-3" style={{ color: accent }}>{category.tagline}</p>
          )}

          <h1 className="font-display font-light text-snow mb-4"
            style={{ fontSize: "clamp(2.5rem,6vw,5rem)" }}
          >
            {category.name}
          </h1>

          {category.description && (
            <p className="text-silk text-base leading-relaxed max-w-lg">
              {category.description}
            </p>
          )}
        </div>
      </section>

      {/* ── Products grid ─────────────────────────────────────────── */}
      <section className="bg-night pt-6 pb-28 px-6">
        <div className="max-w-7xl mx-auto">
          {products.length > 0 && (
            <p className="text-mist text-xs tracking-wider uppercase mb-8 border-b border-iron pb-6">
              {products.length} {products.length === 1 ? "piece" : "pieces"}
            </p>
          )}

          {products.length === 0 ? (
            <div className="py-28 text-center">
              <p className="text-mist text-sm">No pieces yet in this collection.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 lg:gap-6">
              {products.map((product, i) => (
                <Reveal key={product.id} delay={Math.min(i * 40, 320)}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default async function CategoryPage({ params }: Props) {
  // Determine if this is an NSFW category before fetching full data.
  // AgeGateWrapper reads the consent cookie server-side; if missing, the
  // CategoryContent subtree is never rendered (NSFW content stays on the server).
  const isNSFW = NSFW_SLUGS.has(params.slug);

  const content = <CategoryContent slug={params.slug} />;

  if (isNSFW) {
    return <AgeGateWrapper>{content}</AgeGateWrapper>;
  }

  return content;
}
