import Reveal from "@/components/Reveal";

export const metadata = {
  title: "Contact — Puku Prints",
  description: "Get in touch for custom orders, wholesale inquiries, or anything else.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-night pt-32 pb-24 px-6">
      <div className="max-w-2xl mx-auto">
        <Reveal>
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] uppercase text-gold mb-4">
            Get in Touch
          </p>
          <h1 className="font-display text-[clamp(2.5rem,6vw,5rem)] font-light tracking-tightest text-snow mb-8 leading-tight">
            Let&apos;s create something.
          </h1>
        </Reveal>

        <Reveal delay={150}>
          <p className="text-mist text-[1rem] leading-relaxed mb-12">
            For custom orders, bulk inquiries, collaborations, or anything else — reach out. We typically respond within 24 hours.
          </p>

          <div
            className="rounded-rad-lg p-8 mb-8"
            style={{
              background: "rgba(28,28,33,0.7)",
              border: "1px solid rgba(42,42,48,1)",
            }}
          >
            <div className="flex flex-col gap-5">
              <div>
                <label className="text-[0.82rem] font-medium text-mist block mb-2">Name</label>
                <input
                  type="text" placeholder="Your name"
                  className="w-full px-4 py-3 rounded-[12px] border border-iron bg-charcoal text-snow placeholder:text-frost focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold/50 transition-colors text-[0.95rem]"
                />
              </div>
              <div>
                <label className="text-[0.82rem] font-medium text-mist block mb-2">Email</label>
                <input
                  type="email" placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-[12px] border border-iron bg-charcoal text-snow placeholder:text-frost focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold/50 transition-colors text-[0.95rem]"
                />
              </div>
              <div>
                <label className="text-[0.82rem] font-medium text-mist block mb-2">Message</label>
                <textarea
                  placeholder="Tell us about your project…"
                  rows={5}
                  className="w-full px-4 py-3 rounded-[12px] border border-iron bg-charcoal text-snow placeholder:text-frost focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold/50 transition-colors text-[0.95rem] resize-none"
                />
              </div>
              <button
                className="w-full py-4 rounded-full text-[0.9rem] font-semibold text-night transition-all duration-300 hover:-translate-y-0.5"
                style={{
                  background: "linear-gradient(135deg, #c9a84c, #a07830)",
                  boxShadow: "0 8px 32px -8px rgba(201,168,76,0.45)",
                }}
              >
                Send message →
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 text-[0.85rem] text-mist">
            <p>Independent print studio</p>
            <p>Orders ship worldwide — discrete packaging available on all orders</p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
