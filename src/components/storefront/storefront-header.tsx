"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Store, Trash2 } from "lucide-react";
import { Currency } from "@prisma/client";
import { useCart } from "@/components/storefront/cart-provider";
import { PriceDisplay } from "@/components/storefront/price-display";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function StorefrontHeader({
  slug,
  storeName,
  logoUrl,
  currency,
  secondaryCurrency,
  exchangeRate,
  categories = [],
}: {
  slug: string;
  storeName: string;
  logoUrl?: string | null;
  currency: Currency;
  secondaryCurrency?: Currency | null;
  exchangeRate?: number | string | null;
  categories?: Array<{ id: string; name: string; slug: string }>;
}) {
  const { items, totalItems, subtotal, updateQty, removeItem } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 text-slate-900 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-100">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href={`/${slug}`} className="flex items-center gap-2.5">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={storeName}
              className="h-9 w-9 rounded-lg border object-cover"
            />
          ) : (
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: "var(--tuna-primary)" }}
            >
              <Store className="h-5 w-5" />
            </span>
          )}
          <span className="text-lg font-bold tracking-tight">{storeName}</span>
        </Link>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="relative flex items-center gap-2 border-slate-300 bg-white text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              data-testid="cart-trigger"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Carrito</span>
              {totalItems > 0 && (
                <span
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--tuna-primary)" }}
                >
                  {totalItems}
                </span>
              )}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Tu carrito ({totalItems})</DialogTitle>
            </DialogHeader>

            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                <img
                  src="/brand/tuno-curious.jpg"
                  alt="Tuno carrito vacío"
                  className="h-20 w-20 rounded-full border border-slate-200 bg-white object-cover shadow-xs dark:border-slate-700"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Tu carrito está vacío
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    ¡Explora el catálogo y agrega tus productos favoritos!
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex items-center justify-between gap-3 rounded-lg border p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{item.productName}</div>
                        <div className="truncate text-xs text-slate-500">{item.variantName}</div>
                        <PriceDisplay
                          amount={Number.parseFloat(item.unitPrice) * item.qty}
                          currency={currency}
                          secondaryCurrency={secondaryCurrency}
                          exchangeRate={exchangeRate}
                          className="mt-1 text-sm"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          onClick={() => updateQty(item.variantId, item.qty - 1)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          onClick={() => updateQty(item.variantId, item.qty + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-red-600"
                          onClick={() => removeItem(item.variantId)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t pt-3">
                  <span className="text-sm font-medium text-slate-600">Subtotal estimado</span>
                  <PriceDisplay
                    amount={subtotal.toFixed(2)}
                    currency={currency}
                    secondaryCurrency={secondaryCurrency}
                    exchangeRate={exchangeRate}
                    className="text-right text-base"
                  />
                </div>

                <Link href={`/${slug}/checkout`} onClick={() => setOpen(false)} className="block">
                  <Button className="w-full bg-teal-700 text-white hover:bg-teal-800">
                    Proceder al pedido
                  </Button>
                </Link>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
      {categories.length > 0 && (
        <nav className="border-t border-slate-200 bg-white/70 px-4 py-1.5 sm:px-6 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mx-auto flex max-w-6xl items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent("tuna:select-category", { detail: { slug: "all" } })
                );
              }}
              className="shrink-0 font-semibold text-slate-900 hover:underline dark:text-white"
            >
              Todo
            </button>
            {categories.map((cat) => (
              <button
                key={`nav-${cat.id}`}
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("tuna:select-category", { detail: { slug: cat.slug } })
                  );
                }}
                className="shrink-0 hover:text-slate-900 hover:underline dark:hover:text-white"
              >
                {cat.name}
              </button>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
