import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-night flex items-center justify-center px-6 text-center">
      <div>
        <p className="font-display text-[6rem] font-light text-gold leading-none mb-4">404</p>
        <h1 className="font-display text-[2rem] font-light tracking-tightest text-snow mb-4">
          Page not found
        </h1>
        <p className="text-mist text-[0.95rem] mb-8">
          This print seems to have sold out before we could display it.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-[0.88rem] font-semibold text-night"
          style={{ background: "linear-gradient(135deg, #c9a84c, #a07830)" }}
        >
          Back to home →
        </Link>
      </div>
    </div>
  );
}
