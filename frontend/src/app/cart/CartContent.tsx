"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart, cartItemKey } from "@/context/CartContext";
import { formatMoney } from "@/lib/api";
import { logger } from "@/lib/logger";

export default function CartContent() {
  const { items, total, removeItem, updateQty } = useCart();

  if (items.length === 0) {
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

  const currency = items[0]?.currency ?? "INR";

  return (
    <div className="min-h-screen bg-night pt-28 pb-28 px-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-display text-[2.2rem] font-light tracking-tightest text-snow mb-10">
          Your cart
        </h1>

        {/* Item list */}
        <div className="flex flex-col divide-y divide-iron">
          {items.map((item) => {
            const key = cartItemKey(item);
            const thumb = item.images[0]?.url;

            return (
              <div key={key} className="flex gap-5 py-6">
                {/* Thumbnail */}
                <div
                  className="relative w-20 h-20 rounded-8 overflow-hidden flex-shrink-0 bg-charcoal"
                >
                  {thumb ? (
                    <Image
                      src={thumb}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-frost text-xs">
                      —
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <p className="text-snow text-[0.95rem] font-medium leading-snug truncate mb-1">
                    {item.name}
                  </p>
                  <p className="text-gold text-sm">
                    {formatMoney(item.priceCents, item.currency)}
                  </p>

                  {/* Qty stepper */}
                  <div className="flex items-center gap-3 mt-3">
                    <button
                      onClick={() => {
                        logger.debug("cart", "qty-dec", { key, qty: item.quantity - 1 });
                        updateQty(key, item.quantity - 1);
                      }}
                      className="w-7 h-7 rounded-full border border-iron text-mist hover:text-snow hover:border-silk transition-colors text-sm leading-none grid place-items-center"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="text-snow text-sm w-4 text-center tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => {
                        const next = item.quantity + 1;
                        if (next > item.inventory) return;
                        logger.debug("cart", "qty-inc", { key, qty: next });
                        updateQty(key, next);
                      }}
                      disabled={item.quantity >= item.inventory}
                      className="w-7 h-7 rounded-full border border-iron text-mist hover:text-snow hover:border-silk transition-colors text-sm leading-none grid place-items-center disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Line total + remove */}
                <div className="flex flex-col items-end justify-between">
                  <p className="text-snow text-sm font-semibold">
                    {formatMoney(item.priceCents * item.quantity, item.currency)}
                  </p>
                  <button
                    onClick={() => {
                      logger.debug("cart", "remove", { key });
                      removeItem(key);
                    }}
                    className="text-frost hover:text-mist text-xs transition-colors mt-2"
                    aria-label="Remove item"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary + CTA */}
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 pt-8 border-t border-iron">
          <div>
            <p className="text-mist text-xs uppercase tracking-wider mb-1">Subtotal</p>
            <p className="text-snow text-2xl font-light">
              {formatMoney(total, currency)}
            </p>
            <p className="text-frost text-xs mt-1">Shipping calculated at checkout</p>
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            <Link
              href="/checkout"
              onClick={() => logger.debug("cart", "proceed-to-checkout")}
              className="inline-block px-10 py-4 rounded-full text-[0.9rem] font-semibold text-night text-center transition-all duration-300 hover:-translate-y-0.5"
              style={{
                background: "linear-gradient(135deg, #c9a84c, #a07830)",
                boxShadow: "0 8px 32px -8px rgba(201,168,76,.45)",
              }}
            >
              Proceed to checkout
            </Link>
            <Link href="/" className="text-mist hover:text-snow text-xs transition-colors text-center">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
