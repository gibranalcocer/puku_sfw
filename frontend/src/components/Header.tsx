"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import AuthModal from "./AuthModal";
import CartDrawer from "./CartDrawer";
import { logger } from "@/lib/logger";

const NAV = [
  { href: "/category/prints", label: "3D Line Art" },
  { href: "/category/nsfw",   label: "3D Models" },
  { href: "/about",           label: "Studio" },
  { href: "/contact",         label: "Contact" },
];

export default function Header() {
  const { user, logout }  = useAuth();
  const { count }         = useCart();
  const [scrolled, setScrolled]   = useState(false);
  const [hidden, setHidden]       = useState(false);
  const [showAuth, setShowAuth]   = useState(false);
  const [menuOpen, setMenuOpen]   = useState(false);
  const [cartOpen, setCartOpen]   = useState(false);
  const menuRef    = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  // Close mobile menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        menuBtnRef.current && !menuBtnRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
        logger.debug("header", "menu_closed_outside_click");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  // Hide header on scroll-down, show on scroll-up
  useEffect(() => {
    let last = 0;
    const fn = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > last + 10 && y > 140);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-[100] flex justify-center px-5 pt-5 pointer-events-none"
        style={{
          transform: hidden ? "translateY(-110%)" : "translateY(0)",
          transition: "transform .4s cubic-bezier(.22,.61,.36,1)",
        }}
      >
        <nav
          className="pointer-events-auto flex items-center justify-between w-full max-w-6xl px-5 py-2.5 rounded-full"
          style={{
            background:     scrolled ? "rgba(14,14,16,.92)" : "rgba(14,14,16,.55)",
            border:         `1px solid ${scrolled ? "rgba(201,168,76,.2)" : "rgba(240,240,245,.07)"}`,
            backdropFilter: "blur(24px) saturate(160%)",
            boxShadow:      scrolled ? "0 8px 40px rgba(0,0,0,.5)" : "none",
            transition:     "background .4s, border .4s, box-shadow .4s",
          }}
        >
          {/* Logo */}
          <Link
            href="/"
            className="font-display font-light text-snow text-xl tracking-tighter hover:text-gold transition-colors duration-200"
          >
            Puku Prints
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            {NAV.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-xs font-medium tracking-wide text-mist hover:text-snow transition-colors duration-200"
              >
                {l.label}
              </Link>
            ))}
          </div>

          {/* Right cluster */}
          <div className="flex items-center gap-2.5">
            {/* Account link (desktop) */}
            {user ? (
              <Link
                href="/account"
                className="hidden md:block text-xs font-medium text-mist hover:text-snow transition-colors duration-200 px-3 py-1.5"
                onClick={() => logger.debug("header", "account-click")}
              >
                Account
              </Link>
            ) : (
              <button
                onClick={() => { logger.debug("header", "auth-click"); setShowAuth(true); }}
                className="hidden md:block text-xs font-medium text-mist hover:text-snow transition-colors duration-200 px-3 py-1.5"
              >
                Sign in
              </button>
            )}

            {/* Cart icon — opens CartDrawer */}
            <button
              onClick={() => {
                logger.debug("header", "cart-open", { count });
                setCartOpen(true);
              }}
              aria-label={`Cart${count > 0 ? ` (${count} items)` : ""}`}
              className="relative flex items-center justify-center w-8 h-8 rounded-full border border-iron hover:border-gold/40 transition-colors duration-200"
            >
              <svg
                width="14" height="14" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.8"
                className="text-snow"
              >
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {count > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[.55rem] font-bold text-night grid place-items-center bg-gold">
                  {count > 9 ? "9+" : count}
                </span>
              )}
            </button>

            {/* Mobile menu toggle */}
            <button
              ref={menuBtnRef}
              onClick={() => setMenuOpen((v) => !v)}
              className="md:hidden flex items-center justify-center w-8 h-8 rounded-full border border-iron hover:border-gold/40 transition-colors text-snow text-sm"
              aria-label="Menu"
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </nav>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              ref={menuRef}
              key="mobile-menu"
              initial={{ opacity: 0, scale: 0.97, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
              className="absolute top-[72px] left-5 right-5 rounded-24 p-7 pointer-events-auto flex flex-col gap-5"
              style={{
                background: "rgba(14,14,16,.97)",
                border: "1px solid rgba(201,168,76,.15)",
                backdropFilter: "blur(28px)",
              }}
            >
              {NAV.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="text-base font-medium text-snow hover:text-gold transition-colors"
                >
                  {l.label}
                </Link>
              ))}
              {user ? (
                <>
                  <Link
                    href="/account"
                    onClick={() => setMenuOpen(false)}
                    className="text-base font-medium text-snow hover:text-gold transition-colors"
                  >
                    Account
                  </Link>
                  <button
                    onClick={() => { logout(); setMenuOpen(false); }}
                    className="text-base font-medium text-mist hover:text-snow transition-colors text-left"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setShowAuth(true); setMenuOpen(false); }}
                  className="text-base font-medium text-mist hover:text-snow transition-colors text-left"
                >
                  Sign in
                </button>
              )}
              <button
                onClick={() => { setCartOpen(true); setMenuOpen(false); }}
                className="text-base font-medium text-mist hover:text-snow transition-colors text-left"
              >
                Cart {count > 0 && `(${count})`}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Auth modal */}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

      {/* Cart drawer */}
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
