import Reveal from "@/components/Reveal";

export const metadata = {
  title: "About — Puku Prints",
  description: "The studio behind two collections. Uncompromising quality.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-night pt-32 pb-24 px-6">
      <div className="max-w-3xl mx-auto">
        <Reveal>
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] uppercase text-gold mb-4">
            Our Story
          </p>
          <h1 className="font-display text-[clamp(2.5rem,6vw,5rem)] font-light tracking-tightest text-snow mb-8 leading-tight">
            Two collections.
            <br />
            One studio.
          </h1>
        </Reveal>

        <Reveal delay={150} className="prose prose-invert max-w-none">
          <p className="text-mist text-[1.05rem] leading-relaxed mb-6">
            Puku Prints is a premium art print studio built for those who refuse to compromise — on aesthetics or on expression. We make archival-quality prints that hold their own anywhere.
          </p>
          <p className="text-mist text-[1.05rem] leading-relaxed mb-6">
            We operate two distinct collections: our <strong className="text-snow">3D Line Art</strong> line spans gallery-quality archival prints crafted for discerning walls. Our <strong className="text-gold">3D Models</strong> collection is dedicated to bold, expressive form — boundary-pushing, thoughtfully created, responsibly distributed.
          </p>
          <p className="text-mist text-[1.05rem] leading-relaxed mb-6">
            Both collections are printed on the same archival-grade paper with the same UV-resistant inks. There is no &quot;lesser&quot; collection here.
          </p>
          <p className="text-mist text-[1.05rem] leading-relaxed">
            We ship to 50+ countries. Every order is handled with discretion and care.
          </p>
        </Reveal>

        <Reveal delay={300} className="mt-16 grid grid-cols-2 gap-4">
          {[
            { val: "2024", label: "Studio founded" },
            { val: "Global", label: "Reach" },
            { val: "50+", label: "Countries shipped" },
            { val: "2", label: "Exclusive niches" },
          ].map(({ val, label }) => (
            <div
              key={label}
              className="rounded-rad-sm p-6 bg-charcoal border border-iron"
            >
              <p className="font-display text-[2.5rem] font-light text-gold leading-none mb-1">{val}</p>
              <p className="text-[0.78rem] text-mist">{label}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </div>
  );
}
