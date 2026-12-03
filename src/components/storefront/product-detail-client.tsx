"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Currency } from "@prisma/client";
import { ArrowLeft, Check, Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/storefront/cart-provider";
import { PriceDisplay } from "@/components/storefront/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function ProductDetailClient({
  slug,
  currency,
  secondaryCurrency,
  exchangeRate,
  product,
}: {
  slug: string;
  currency: Currency;
  secondaryCurrency?: Currency | null;
  exchangeRate?: number | string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    category: { name: string } | null;
    primaryMediaAsset: { fullUrl: string; thumbUrl: string } | null;
    variants: Array<{
      id: string;
      sku: string;
      name: string;
      price: string;
      compareAtPrice: string | null;
      stock: number;
      trackStock: boolean;
      attributes: unknown;
    }>;
  };
}) {
  const { addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? ""
  );
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  function handleAdd() {
    if (!selectedVariant) return;
    addItem(
      {
        variantId: selectedVariant.id,
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        variantName: selectedVariant.name,
        sku: selectedVariant.sku,
        unitPrice: selectedVariant.price,
        imageUrl: product.primaryMediaAsset?.thumbUrl ?? null,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href={`/${slug}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al catálogo
      </Link>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl border bg-slate-100">
          {product.primaryMediaAsset ? (
            <img
              src={product.primaryMediaAsset.fullUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Sin imagen disponible
            </div>
          )}
        </div>

        <div className="space-y-5">
          {product.category && <Badge variant="secondary">{product.category.name}</Badge>}
          <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>

          {selectedVariant && (
            <PriceDisplay
              amount={selectedVariant.price}
              currency={currency}
              secondaryCurrency={secondaryCurrency}
              exchangeRate={exchangeRate}
              className="text-2xl"
              secondaryClassName="mt-1 text-sm text-slate-500"
            />
          )}

          {product.description && (
            <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>
          )}

          {product.variants.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold">Opciones disponibles</div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`rounded-lg border px-3 py-2 text-sm transition ${
                      selectedVariant?.id === v.id
                        ? "border-2 font-semibold"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                    style={
                      selectedVariant?.id === v.id
                        ? { borderColor: "var(--tuna-primary)" }
                        : undefined
                    }
                  >
                    {v.name}
                  </button>
                ))}
              </div>
              {selectedVariant && (
                <p className="text-xs text-slate-500">
                  SKU: {selectedVariant.sku} ·{" "}
                  {selectedVariant.trackStock
                    ? `Disponibles: ${selectedVariant.stock}`
                    : "Disponible bajo pedido"}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <div className="flex items-center rounded-lg border">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-10 text-center text-sm font-semibold">{qty}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQty((q) => Math.min(999, q + 1))}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <Button
              type="button"
              onClick={handleAdd}
              disabled={!selectedVariant}
              className="flex-1 text-white"
              style={{ backgroundColor: "var(--tuna-primary)" }}
            >
              {added ? (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Agregado al carrito
                </>
              ) : (
                <>
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Agregar al carrito
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
