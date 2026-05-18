"use client";

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useCallback,
  useRef,
} from "react";
import type { ProductListItem } from "@/lib/api";
import {
  apiGetCart,
  apiAddToCart,
  apiUpdateCartQty,
  apiRemoveFromCart,
} from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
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
  const { accessToken, isLoading: authLoading } = useAuth();
  // Track the access token we last synced with to detect login/logout transitions
  const lastSyncedToken = useRef<string | null>(undefined as unknown as null);

  // Hydrate from localStorage on first render (fast, offline-safe)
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
    } catch { /* corrupt storage — ignore */ }
  }, []);

  // Persist to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch { /* quota exceeded — ignore */ }
  }, [state.items]);

  // Sync with backend after auth resolves (and on login/logout transitions)
  useEffect(() => {
    if (authLoading) return;
    // Skip if token hasn't changed since last sync
    if (lastSyncedToken.current === accessToken) return;
    lastSyncedToken.current = accessToken;

    logger.debug("cart", "syncing with backend", { authed: !!accessToken });
    apiGetCart(accessToken)
      .then((cart) => {
        if (!cart.items.length) return;
        // Map server items to CartItem shape, merging with existing localStorage state
        const serverItems: CartItem[] = cart.items.map((si) => ({
          id: si.productId,
          slug: si.product.slug,
          name: si.product.name,
          priceCents: si.unitPriceCents,
          compareAtCents: null,
          currency: cart.currency,
          images: si.product.images,
          inventory: 999, // server doesn't return inventory on cart; assume available
          category: null,
          quantity: si.qty,
        }));
        dispatch({ type: "HYDRATE", items: serverItems });
        logger.debug("cart", "server-synced", { count: serverItems.length });
      })
      .catch((err) => {
        logger.debug("cart", "server-sync-failed (offline?)", { err: String(err) });
      });
  }, [accessToken, authLoading]);

  const addItem = useCallback(
    (raw: Omit<CartItem, "quantity"> & { quantity?: number }) => {
      const item: CartItem = { ...raw, quantity: raw.quantity ?? 1 };
      // Optimistic update
      dispatch({ type: "ADD", item });
      logger.debug("cart", "item added", { id: item.id, qty: item.quantity });
      // Background sync with backend
      apiAddToCart(item.id, item.quantity, accessToken).catch((err) => {
        logger.error("cart", "add-to-cart API failed", { err: String(err) });
      });
    },
    [accessToken],
  );

  const removeItem = useCallback(
    (itemKey: string) => {
      dispatch({ type: "REMOVE", itemKey });
      logger.debug("cart", "item removed", { itemKey });
      const productId = itemKey.split(":")[0];
      apiRemoveFromCart(productId, accessToken).catch((err) => {
        logger.error("cart", "remove-from-cart API failed", { err: String(err) });
      });
    },
    [accessToken],
  );

  const updateQty = useCallback(
    (itemKey: string, quantity: number) => {
      dispatch({ type: "UPDATE_QTY", itemKey, quantity });
      const productId = itemKey.split(":")[0];
      apiUpdateCartQty(productId, quantity, accessToken).catch((err) => {
        logger.error("cart", "update-qty API failed", { err: String(err) });
      });
    },
    [accessToken],
  );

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
