"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CheckCircle2, ShoppingBag } from "lucide-react";

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantName: string;
  sku: string;
  unitPrice: string;
  qty: number;
  imageUrl?: string | null;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  updateQty: (variantId: string, qty: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  hydrated: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  storeSlug,
  children,
}: {
  storeSlug: string;
  children: React.ReactNode;
}) {
  const storageKey = `tuna_cart_${storeSlug}`;
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toastItem, setToastItem] = useState<{ name: string; qty: number } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
      } catch {
        // Ignore invalid localStorage payload
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  }, [items, hydrated, storageKey]);

  const addItem = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    const safeQty = Math.max(1, Math.min(999, qty));
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === item.variantId);
      if (existing) {
        return prev.map((i) =>
          i.variantId === item.variantId ? { ...i, qty: Math.min(999, i.qty + safeQty) } : i
        );
      }
      return [...prev, { ...item, qty: safeQty }];
    });
    setToastItem({ name: item.productName, qty: safeQty });
  }, []);

  useEffect(() => {
    if (!toastItem) return;
    const t = setTimeout(() => setToastItem(null), 2400);
    return () => clearTimeout(t);
  }, [toastItem]);

  const updateQty = useCallback((variantId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId ? { ...i, qty: Math.min(999, qty) } : i
      )
    );
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((acc, item) => acc + item.qty, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (acc, item) => acc + Number.parseFloat(item.unitPrice) * item.qty,
        0
      ),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      subtotal,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      hydrated,
    }),
    [items, totalItems, subtotal, addItem, updateQty, removeItem, clearCart, hydrated]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {toastItem && (
        <div className="pointer-events-none fixed bottom-20 right-5 z-50 animate-in fade-in slide-in-from-bottom-4 zoom-in-95 duration-200">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 shadow-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div className="text-sm">
              <div className="font-semibold text-slate-900">¡Agregado al carrito!</div>
              <div className="flex items-center gap-1 text-xs text-slate-600">
                <ShoppingBag className="h-3 w-3" />
                <span>
                  {toastItem.qty}x {toastItem.name}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
