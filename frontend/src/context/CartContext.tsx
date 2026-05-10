"use client";

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useCallback,
} from "react";
import type { ProductListItem } from "@/lib/api";
import { logger } from "@/lib/logger";

export type CartItem = ProductListItem & {
  quantity: number;
  filament?: string;
  color?: string;
};

type CartState = { items: CartItem[] };

type CartAction =
  | { type: "HYDRATE"; items: CartItem[] }
  | { type: "ADD"; item: CartItem }
  | { type: "REMOVE"; itemKey: string }
  | { type: "UPDATE_QTY"; itemKey: string; quantity: number }
  | { type: "CLEAR" };

type CartContextValue = {
  items: CartItem[];
  count: number;
  total: number;
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  removeItem: (itemKey: string) => void;
  updateQty: (itemKey: string, qty: number) => void;
  clearCart: () => void;
};

export function cartItemKey(item: Pick<CartItem, "id" | "filament" | "color">) {
  return `${item.id}:${item.filament ?? ""}:${item.color ?? ""}`;
}

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "HYDRATE":
      return { items: action.items };
    case "ADD": {
      const key = cartItemKey(action.item);
      const idx = state.items.findIndex((i) => cartItemKey(i) === key);
      if (idx !== -1) {
        const updated = [...state.items];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + action.item.quantity };
        return { items: updated };
      }
      return { items: [...state.items, action.item] };
    }
    case "REMOVE":
      return { items: state.items.filter((i) => cartItemKey(i) !== action.itemKey) };
    case "UPDATE_QTY": {
      if (action.quantity <= 0)
        return { items: state.items.filter((i) => cartItemKey(i) !== action.itemKey) };
      return {
        items: state.items.map((i) =>
          cartItemKey(i) === action.itemKey ? { ...i, quantity: action.quantity } : i,
        ),
      };
    }
    case "CLEAR":
      return { items: [] };
    default:
      return state;
  }
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "puku_cart_v3";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [] });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          dispatch({ type: "HYDRATE", items: parsed });
          logger.debug("cart", "hydrated from storage", { count: parsed.length });
        }
      }
    } catch { /* corrupt storage */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch { /* quota exceeded */ }
  }, [state.items]);

  const addItem = useCallback(
    (raw: Omit<CartItem, "quantity"> & { quantity?: number }) => {
      const item: CartItem = { ...raw, quantity: raw.quantity ?? 1 };
      dispatch({ type: "ADD", item });
      logger.debug("cart", "item added", { id: item.id, qty: item.quantity });
    },
    [],
  );

  const removeItem = useCallback((itemKey: string) => {
    dispatch({ type: "REMOVE", itemKey });
    logger.debug("cart", "item removed", { itemKey });
  }, []);

  const updateQty = useCallback((itemKey: string, quantity: number) => {
    dispatch({ type: "UPDATE_QTY", itemKey, quantity });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR" });
    logger.debug("cart", "cleared");
  }, []);

  const count = state.items.reduce((s, i) => s + i.quantity, 0);
  const total = state.items.reduce((s, i) => s + i.priceCents * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items: state.items, count, total, addItem, removeItem, updateQty, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside <CartProvider>");
  return ctx;
}
