"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCart, cartItemKey } from "@/context/CartContext";
import { formatMoney } from "@/lib/api";
import { logger } from "@/lib/logger";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function CartDrawer({ isOpen, onClose }: Props) {
  const { items, count, total, updateQty, removeItem, clearCart } = useCart();
  const currency = items[0]?.currency ?? "INR";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[110] bg-night/75 backdrop-blur-sm"
            onClick={() => { logger.debug("cart-drawer", "backdrop-close"); onClose(); }}
          />

          {/* Panel */}
          <motion.aside
            key="cart-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.38, ease: [0.22, 0.61, 0.36, 1] }}
            className="fixed right-0 top-0 bottom-0 z-[120] w-full max-w-[420px] flex flex-col"
            style={{
              background: "rgba(12,12,14,.98)",
              borderLeft: "1px solid rgba(201,168,76,.13)",
              boxShadow: "-24px 0 64px rgba(0,0,0,.7), 0 0 40px -20px rgba(201,168,76,.08)",
            }}
          >
            {/* ── Header ── */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-iron flex-shrink-0">
              <div className="flex items-center gap-3">
                <span className="font-display font-light text-snow text-xl tracking-tight">Cart</span>
                {count > 0 && (
                  <span className="w-5 h-5 rounded-full text-[.6rem] font-bold text-night grid place-items-center bg-gold">
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label="Close cart"
                className="w-8 h-8 rounded-full border border-iron hover:border-gold/40 flex items-center justify-center text-mist hover:text-snow transition-all duration-200"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* ── Empty state ── */}
            {items.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-8">
                <div className="w-14 h-14 rounded-full border border-iron flex items-center justify-center text-frost">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                </div>
                <p className="text-mist text-sm">Your cart is empty</p>
                <button
                  onClick={onClose}
                  className="text-xs text-gold hover:text-gold-light transition-colors underline underline-offset-2"
                >
                  Continue browsing
                </button>
              </div>
            )}

            {/* ── Line items ── */}
            {items.length > 0 && (
              <div className="flex-1 overflow-y-auto py-3 px-6 flex flex-col gap-0 min-h-0">
                {items.map((item) => {
                  const key = cartItemKey(item);
                  const img = item.images[0];
                  return (
                    <div
                      key={key}
                      className="flex gap-4 py-4 border-b border-iron/50 last:border-0"
                    >
                      {/* Thumbnail */}
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={onClose}
                        className="relative w-16 h-20 rounded-8 overflow-hidden bg-charcoal flex-shrink-0 block"
                      >
                        {img?.url ? (
                          <Image
                            src={img.url}
                            alt={img.alt ?? item.name}
                            fill
                            className="object-cover"
                            sizes="64px"
                            unoptimized
                          />
                        ) : (
                          <div className="absolute inset-0 bg-graphite" />
                        )}
                      </Link>

                      {/* Info */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={onClose}
                            className="text-snow text-sm font-medium leading-snug line-clamp-2 hover:text-gold transition-colors duration-200"
                          >
                            {item.name}
                          </Link>
                          <p className="text-gold text-sm font-semibold mt-1">
                            {formatMoney(item.priceCents * item.quantity, item.currency)}
                          </p>
                          {(item.filament || item.color) && (
                            <p className="text-2xs text-mist mt-0.5">
                              {[item.filament, item.color].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>

                        {/* Qty stepper + remove */}
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center rounded-full border border-iron overflow-hidden">
                            <button
                              onClick={() => {
                                logger.debug("cart", "qty-decrement", { id: item.id });
                                updateQty(key, item.quantity - 1);
                              }}
                              className="w-7 h-7 flex items-center justify-center text-mist hover:text-snow hover:bg-graphite transition-all text-sm leading-none"
                              aria-label="Decrease quantity"
                            >
                              –
                            </button>
                            <span className="w-7 text-center text-snow text-xs font-medium select-none">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => {
                                logger.debug("cart", "qty-increment", { id: item.id });
                                updateQty(key, item.quantity + 1);
                              }}
                              className="w-7 h-7 flex items-center justify-center text-mist hover:text-snow hover:bg-graphite transition-all text-sm leading-none"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                          <button
                            onClick={() => {
                              logger.debug("cart", "remove", { id: item.id });
                              removeItem(key);
                            }}
                            className="text-2xs text-frost hover:text-mist transition-colors duration-200"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── Footer ── */}
            {items.length > 0 && (
              <div
                className="px-6 py-5 border-t border-iron flex-shrink-0 space-y-3"
                style={{ background: "rgba(10,10,12,.9)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-mist text-sm">Subtotal</span>
                  <span className="text-snow font-semibold text-base">
                    {formatMoney(total, currency)}
                  </span>
                </div>
                <p className="text-2xs text-frost">Shipping and taxes calculated at checkout</p>
                <Link
                  href="/checkout"
                  onClick={() => { logger.debug("cart-drawer", "checkout-click"); onClose(); }}
                  className="block w-full py-3.5 rounded-full text-sm font-semibold text-night text-center transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                  style={{
                    background: "linear-gradient(135deg, #c9a84c, #a07830)",
                    boxShadow: "0 8px 28px -8px rgba(201,168,76,.5)",
                  }}
                >
                  Checkout
                </Link>
                <button
                  onClick={() => { logger.debug("cart-drawer", "clear-cart"); clearCart(); }}
                  className="block w-full text-center text-xs text-frost hover:text-mist transition-colors py-1"
                >
                  Clear cart
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
