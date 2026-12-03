"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Currency } from "@prisma/client";
import { Plus, Search, ShoppingCart, Sparkles } from "lucide-react";
import { useCart } from "@/components/storefront/cart-provider";
import { PriceDisplay } from "@/components/storefront/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface CatalogVariant {
  id: string;
  sku: string;
  name: string;
  price: string;
  compareAtPrice: string | null;
  stock: number;
  trackStock: boolean;
}

interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isFeatured: boolean;
  category: { id: string; name: string; slug: string } | null;
  primaryMediaAsset: { id: string; fullUrl: string; thumbUrl: string } | null;
  variants: CatalogVariant[];
}

export function StorefrontCatalog({
  slug,
  currency,
  secondaryCurrency,
  exchangeRate,
  categories,
  products,
}: {
  slug: string;
  currency: Currency;
  secondaryCurrency?: Currency | null;
  exchangeRate?: number | string | null;
  categories: Array<{ id: string; name: string; slug: string }>;
  products: CatalogProduct[];
}) {
  const { addItem } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [addedId, setAddedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        selectedCategory === "all" || p.category?.slug === selectedCategory;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, selectedCategory, query]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.isFeatured),
    [products]
  );

  function handleQuickAdd(product: CatalogProduct) {
    const v = product.variants[0];
    if (!v) return;
    addItem({
      variantId: v.id,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      variantName: v.name,
      sku: v.sku,
      unitPrice: v.price,
      imageUrl: product.primaryMediaAsset?.thumbUrl ?? null,
    });
    setAddedId(product.id);
    setTimeout(() => setAddedId((curr) => (curr === product.id ? null : curr)), 1200);
  }

  return (
    <div id="catalogo" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {featuredProducts.length > 0 && selectedCategory === "all" && !query && (
        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: "var(--tuna-accent)" }} />
            <h2 className="text-lg font-bold">Destacados</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.slice(0, 4).map((product) => {
              const firstVariant = product.variants[0];
              if (!firstVariant) return null;
              return (
                <Card key={`feat-${product.id}`} className="overflow-hidden border-slate-200">
                  <Link href={`/${slug}/producto/${product.slug}`} className="block">
                    <div className="aspect-[4/3] bg-slate-100">
                      {product.primaryMediaAsset ? (
                        <img
                          src={product.primaryMediaAsset.thumbUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          Sin imagen
                        </div>
                      )}
                    </div>
                  </Link>
                  <CardContent className="p-4">
                    <Link
                      href={`/${slug}/producto/${product.slug}`}
                      className="line-clamp-1 font-semibold hover:underline"
                    >
                      {product.name}
                    </Link>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <PriceDisplay
                        amount={firstVariant.price}
                        currency={currency}
                        secondaryCurrency={secondaryCurrency}
                        exchangeRate={exchangeRate}
                      />
                      <Button
                        size="sm"
                        className="text-white"
                        style={{ backgroundColor: "var(--tuna-primary)" }}
                        onClick={() => handleQuickAdd(product)}
                      >
                        {addedId === product.id ? "¡Listo!" : <Plus className="h-4 w-4" />}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              selectedCategory === "all"
                ? "text-white"
                : "border bg-white text-slate-700 hover:bg-slate-50"
            }`}
            style={
              selectedCategory === "all" ? { backgroundColor: "var(--tuna-primary)" } : undefined
            }
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                selectedCategory === cat.slug
                  ? "text-white"
                  : "border bg-white text-slate-700 hover:bg-slate-50"
              }`}
              style={
                selectedCategory === cat.slug
                  ? { backgroundColor: "var(--tuna-primary)" }
                  : undefined
              }
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar productos..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border bg-white py-12 text-center text-sm text-slate-500">
          No hay productos disponibles con este filtro.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((product) => {
            const firstVariant = product.variants[0];
            if (!firstVariant) return null;
            return (
              <Card key={product.id} className="flex flex-col overflow-hidden">
                <Link href={`/${slug}/producto/${product.slug}`} className="block">
                  <div className="aspect-[4/3] bg-slate-100">
                    {product.primaryMediaAsset ? (
                      <img
                        src={product.primaryMediaAsset.thumbUrl}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Sin imagen
                      </div>
                    )}
                  </div>
                </Link>
                <CardContent className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    {product.category && (
                      <Badge variant="secondary" className="mb-1.5 text-[11px]">
                        {product.category.name}
                      </Badge>
                    )}
                    <Link
                      href={`/${slug}/producto/${product.slug}`}
                      className="block font-semibold hover:underline"
                    >
                      {product.name}
                    </Link>
                    {product.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-2">
                    <PriceDisplay
                      amount={firstVariant.price}
                      currency={currency}
                      secondaryCurrency={secondaryCurrency}
                      exchangeRate={exchangeRate}
                    />
                    {product.variants.length > 1 ? (
                      <Link href={`/${slug}/producto/${product.slug}`}>
                        <Button size="sm" variant="outline">
                          Elegir
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        className="text-white"
                        style={{ backgroundColor: "var(--tuna-primary)" }}
                        onClick={() => handleQuickAdd(product)}
                      >
                        <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                        {addedId === product.id ? "Agregado" : "Agregar"}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
