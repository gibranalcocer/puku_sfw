"use client";

import { useState } from "react";
import { useCart } from "@/context/CartContext";
import type { ProductListItem } from "@/lib/api";
import { logger } from "@/lib/logger";

interface Props {
  product: ProductListItem;
}

export default function AddToCartButton({ product }: Props) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(product);
    logger.debug("product-page", "add-to-cart", { id: product.id });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (product.inventory === 0) {
    return (
      <div
        className="w-full py-4 rounded-full text-center text-sm font-semibold text-frost"
        style={{ border: "1px solid rgba(42,42,48,1)" }}
      >
        Out of stock
      </div>
    );
  }

  return (
    <button
      onClick={handleAdd}
      className="w-full py-4 rounded-full text-sm font-semibold text-night transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
      style={{
        background: added
          ? "linear-gradient(135deg, #5a8a5a, #3d6b3d)"
          : "linear-gradient(135deg, #c9a84c, #a07830)",
        boxShadow: added
          ? "0 8px 32px -8px rgba(90,138,90,.45)"
          : "0 8px 32px -8px rgba(201,168,76,.45)",
        transition: "background .4s, box-shadow .4s, transform .2s",
      }}
    >
      {added ? "Added to cart ✓" : "Add to cart"}
    </button>
  );
}
