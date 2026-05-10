import Link from "next/link";

export const metadata = {
  title: "Cart — Puku Prints",
};

export default function CartPage() {
  return (
    <div className="min-h-screen bg-night pt-32 pb-24 px-6">
      <div className="max-w-2xl mx-auto text-center">
        <p className="font-display text-[4rem] font-light text-gold leading-none mb-4">∅</p>
        <h1 className="font-display text-[2rem] font-light tracking-tightest text-snow mb-4">
          Your cart is empty
        </h1>
        <p className="text-mist text-[0.95rem] mb-8">
          Browse both collections and find something that speaks to you.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link
            href="/category/prints"
            className="px-7 py-3 rounded-full text-[0.88rem] font-semibold text-night"
            style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
          >
            Premium Prints
          </Link>
          <Link
            href="/category/nsfw"
            className="px-7 py-3 rounded-full text-[0.88rem] font-semibold text-snow border border-iron hover:border-gold/40 transition-colors"
          >
            NSFW Collection
          </Link>
        </div>
      </div>
    </div>
  );
}
