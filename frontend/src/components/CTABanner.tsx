import Link from "next/link";
import Reveal from "./Reveal";

export default function CTABanner() {
  return (
    <section className="relative overflow-hidden bg-night py-28 px-6">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(201,168,76,.06) 0%, transparent 70%)"
      }} />

      {/* Horizontal rule accent */}
      <div className="absolute top-0 inset-x-0 h-px" style={{
        background: "linear-gradient(90deg, transparent 0%, rgba(201,168,76,.3) 40%, rgba(201,168,76,.3) 60%, transparent 100%)"
      }} />

      <Reveal className="relative max-w-2xl mx-auto text-center">
        <p className="label mb-4">Custom Orders</p>
        <h2 className="font-display font-light text-snow mb-5"
          style={{ fontSize: "clamp(2rem,4.5vw,3.5rem)" }}
        >
          Have something unique in mind?
        </h2>
        <p className="text-mist text-base leading-relaxed max-w-md mx-auto mb-10">
          We take custom commissions for both collections. Share your vision —
          our studio will bring it to life in archival-quality print.
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center gap-3 px-9 py-4 rounded-full text-sm font-semibold text-night transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
          style={{
            background: "linear-gradient(135deg, #c9a84c, #a07830)",
            boxShadow: "0 8px 40px -8px rgba(201,168,76,.55)",
          }}
        >
          Start a custom order
          <span className="w-5 h-px bg-current" />
        </Link>
      </Reveal>
    </section>
  );
}
