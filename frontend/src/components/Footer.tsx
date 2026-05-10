import Link from "next/link";

const COLLECTIONS = [
  { href: "/category/prints", label: "3D Line Art" },
  { href: "/category/nsfw",   label: "3D Models" },
  { href: "/contact",         label: "Custom Orders" },
];

const STUDIO = [
  { href: "/about",   label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/cart",    label: "Cart" },
];

const SOCIAL = [
  { href: "#", label: "Instagram" },
  { href: "#", label: "Pinterest" },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-night border-t border-iron">
      {/* Gold accent line */}
      <div className="h-px w-full" style={{
        background: "linear-gradient(90deg, transparent 0%, rgba(201,168,76,.35) 30%, rgba(201,168,76,.6) 50%, rgba(201,168,76,.35) 70%, transparent 100%)"
      }} />

      <div className="max-w-7xl mx-auto px-6 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-iron">
          {/* Brand block */}
          <div className="md:col-span-5">
            <Link href="/" className="font-display font-light text-snow text-2xl tracking-tighter hover:text-gold transition-colors duration-200 block mb-4">
              Puku Prints
            </Link>
            <p className="text-mist text-sm leading-relaxed max-w-xs mb-6">
              Premium art print studio crafting bold, archival-quality prints.
              Two collections, one uncompromising standard.
            </p>
            <div className="flex gap-5">
              {SOCIAL.map(s => (
                <a key={s.label} href={s.href}
                  className="text-xs font-medium tracking-wide text-mist hover:text-gold transition-colors duration-200"
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>

          {/* Spacer */}
          <div className="hidden md:block md:col-span-2" />

          {/* Collections */}
          <div className="md:col-span-2">
            <p className="label mb-5">Collections</p>
            <ul className="flex flex-col gap-3">
              {COLLECTIONS.map(l => (
                <li key={l.href}>
                  <Link href={l.href}
                    className="text-sm text-mist hover:text-snow transition-colors duration-200"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Studio */}
          <div className="md:col-span-2">
            <p className="label mb-5">Studio</p>
            <ul className="flex flex-col gap-3">
              {STUDIO.map(l => (
                <li key={l.href}>
                  <Link href={l.href}
                    className="text-sm text-mist hover:text-snow transition-colors duration-200"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-8">
          <p className="text-xs text-frost">
            © {year} Puku Prints. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
