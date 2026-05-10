import VideoHero from "@/components/VideoHero";
import NicheShowcase from "@/components/NicheShowcase";
import StatsStrip from "@/components/StatsStrip";
import Marquee from "@/components/Marquee";
import ProductCard from "@/components/ProductCard";
import CTABanner from "@/components/CTABanner";
import Reveal from "@/components/Reveal";
import ScrollCanvas from "@/components/ScrollCanvas";
import ScrollSection from "@/components/ScrollSection";
import TiltCard from "@/components/TiltCard";
import { getProducts } from "@/lib/api";

export const revalidate = 60;

const MARQUEE_ITEMS = [
  "3D Line Art",
  "3D Models",
  "Archival Quality",
  "Crafted with Care",
  "Worldwide Shipping",
  "Limited Editions",
  "Fine Art Paper",
  "300gsm Cotton Rag",
];

export default async function HomePage() {
  const { items: products } = await getProducts({ limit: 8 });

  return (
    /*
     * ScrollCanvas establishes the shared scroll listener and mounts the
     * atmospheric overlays (vignette + depth grid).  All children are RSC-safe
     * — server-rendered HTML is passed through the client boundary.
     */
    <ScrollCanvas>

      {/* ── 1. Hero — recedes into depth as you scroll away ────────────── */}
      <ScrollSection depth={1} mode="recede">
        <VideoHero />
      </ScrollSection>

      {/* ── 2. Marquee band — shallow depth, almost flat ───────────────── */}
      <ScrollSection depth={0.25}>
        <Marquee items={MARQUEE_ITEMS} />
      </ScrollSection>

      {/* ── 3. Stats strip — mid depth ─────────────────────────────────── */}
      <ScrollSection depth={0.45}>
        <StatsStrip />
      </ScrollSection>

      {/* ── 4. Niche showcase — the "main gallery hall": deepest effect ─── */}
      <ScrollSection depth={0.85}>
        <NicheShowcase />
      </ScrollSection>

      {/* ── 5. Featured products ─────────────────────────────────────────── */}
      {products.length > 0 && (
        <ScrollSection depth={0.6}>
          <section className="bg-night py-28 px-6">
            <div className="max-w-7xl mx-auto">
              <Reveal className="text-center mb-16">
                <p className="label mb-3">Curated Selection</p>
                <h2
                  className="font-display font-light text-snow"
                  style={{ fontSize: "clamp(2rem,4.5vw,3.5rem)" }}
                >
                  New arrivals
                </h2>
              </Reveal>

              {/*
               * Each ProductCard is individually wrapped in TiltCard so the
               * mouse-tracking 3D tilt activates on hover.  The existing
               * ProductCard component is completely unchanged.
               */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 lg:gap-6">
                {products.map((product, i) => (
                  <Reveal key={product.id} delay={i * 50}>
                    <TiltCard>
                      <ProductCard product={product} />
                    </TiltCard>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        </ScrollSection>
      )}

      {/* ── 6. Studio callout ─────────────────────────────────────────────── */}
      <ScrollSection depth={0.4}>
        <section className="bg-charcoal py-28 px-6 border-y border-iron">
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
            <Reveal>
              <p className="label mb-4">The Studio</p>
              <h2
                className="font-display font-light text-snow mb-6"
                style={{ fontSize: "clamp(2rem,4vw,3.2rem)" }}
              >
                Printed with intention.
                <br />
                <em className="not-italic" style={{ color: "#c9a84c" }}>
                  Shipped with care.
                </em>
              </h2>
              <p className="text-mist text-sm leading-relaxed max-w-sm">
                Every piece is produced on archival-grade 300gsm cotton rag using
                UV-resistant pigment inks. We operate from our studio and ship to
                collectors in 50+ countries — holding both collections to the same
                uncompromising standard.
              </p>
            </Reveal>

            <div className="grid grid-cols-2 gap-4">
              {[
                { val: "300gsm", label: "Cotton rag paper" },
                { val: "50+", label: "Countries shipped" },
                { val: "100%", label: "Archival inks" },
                { val: "∞", label: "Quality guarantee" },
              ].map(({ val, label }, i) => (
                <Reveal key={label} delay={i * 80}>
                  <div
                    className="rounded-2xl p-6 bg-graphite border border-iron hover:border-gold/30 transition-colors duration-300"
                    style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.3)" }}
                  >
                    <p
                      className="stat-number leading-none mb-2"
                      style={{ fontSize: "clamp(1.8rem,3.5vw,2.5rem)" }}
                    >
                      {val}
                    </p>
                    <p className="text-xs tracking-wider uppercase text-mist">
                      {label}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </ScrollSection>

      {/* ── 7. CTA banner — final chamber, close and intimate ─────────────── */}
      <ScrollSection depth={0.5}>
        <CTABanner />
      </ScrollSection>

    </ScrollCanvas>
  );
}
