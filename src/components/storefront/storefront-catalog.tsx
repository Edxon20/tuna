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
  layoutPreset = "VISUAL_CATEGORIES",
  templatePreset = "BODEGA",
  categories,
  products,
}: {
  slug: string;
  currency: Currency;
  secondaryCurrency?: Currency | null;
  exchangeRate?: number | string | null;
  layoutPreset?: string;
  templatePreset?: string;
  categories: Array<{ id: string; name: string; slug: string; imageUrl?: string | null }>;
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

  const cardAspectClass = templatePreset === "ROPA" ? "aspect-[3/4]" : "aspect-[4/3]";
  const cardRadiusClass =
    templatePreset === "PASTELERIA"
      ? "rounded-3xl"
      : templatePreset === "MINIMAL"
        ? "rounded-none border-neutral-200"
        : "rounded-xl";

  if (layoutPreset === "HERO_TAGS") {
    const grouped = categories
      .map((cat) => ({
        category: cat,
        items: filtered.filter((p) => p.category?.slug === cat.slug),
      }))
      .filter((g) => g.items.length > 0);
    const uncategorized = filtered.filter((p) => !p.category);

    return (
      <div id="catalogo" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {grouped.map((g) => (
              <a
                key={`jump-${g.category.id}`}
                href={`#cat-${g.category.slug}`}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {g.category.name} ({g.items.length})
              </a>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar en el menú..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {grouped.length === 0 && uncategorized.length === 0 ? (
          <div className="rounded-xl border bg-white py-12 text-center text-sm text-slate-500">
            No hay productos disponibles con este filtro.
          </div>
        ) : (
          <div className="space-y-10">
            {grouped.map((g) => (
              <section key={g.category.id} id={`cat-${g.category.slug}`} className="scroll-mt-24">
                <div className="mb-4 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-16 sm:w-16">
                    {g.category.imageUrl ? (
                      <img
                        src={g.category.imageUrl}
                        alt={g.category.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center text-base font-black text-white"
                        style={{
                          background: `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
                        }}
                      >
                        {g.category.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-extrabold sm:text-xl">{g.category.name}</h2>
                    <p className="text-xs text-slate-500">
                      {g.items.length} {g.items.length === 1 ? "producto" : "productos"} en esta lista
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                  {g.items.map((product) => {
                    const firstVariant = product.variants[0];
                    if (!firstVariant) return null;
                    return (
                      <div
                        key={product.id}
                        className="flex items-center gap-3 p-3.5 transition hover:bg-slate-50/70 sm:gap-5 sm:p-4 dark:hover:bg-slate-800/50"
                      >
                        <Link
                          href={`/${slug}/producto/${product.slug}`}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-24"
                        >
                          {product.primaryMediaAsset ? (
                            <img
                              src={product.primaryMediaAsset.thumbUrl}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[11px] text-slate-400">
                              Sin imagen
                            </div>
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/${slug}/producto/${product.slug}`}
                            className="line-clamp-1 text-sm font-bold hover:underline sm:text-base"
                          >
                            {product.name}
                          </Link>
                          {product.description && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 sm:text-sm">
                              {product.description}
                            </p>
                          )}
                          <div className="mt-2">
                            <PriceDisplay
                              amount={firstVariant.price}
                              currency={currency}
                              secondaryCurrency={secondaryCurrency}
                              exchangeRate={exchangeRate}
                            />
                          </div>
                        </div>
                        <div className="shrink-0">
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
                              <Plus className="mr-1 h-4 w-4" />
                              {addedId === product.id ? "¡Listo!" : "Agregar"}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}

            {uncategorized.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-extrabold">Otros productos</h2>
                <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                  {uncategorized.map((product) => {
                    const firstVariant = product.variants[0];
                    if (!firstVariant) return null;
                    return (
                      <div key={product.id} className="flex items-center justify-between gap-3 p-4">
                        <div className="min-w-0">
                          <Link href={`/${slug}/producto/${product.slug}`} className="font-semibold hover:underline">
                            {product.name}
                          </Link>
                          <div className="mt-1">
                            <PriceDisplay
                              amount={firstVariant.price}
                              currency={currency}
                              secondaryCurrency={secondaryCurrency}
                              exchangeRate={exchangeRate}
                            />
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="text-white"
                          style={{ backgroundColor: "var(--tuna-primary)" }}
                          onClick={() => handleQuickAdd(product)}
                        >
                          <Plus className="mr-1 h-4 w-4" />
                          {addedId === product.id ? "¡Listo!" : "Agregar"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div id="catalogo" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {layoutPreset === "COMPACT_MOBILE" && categories.length > 0 && (
        <section className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-extrabold tracking-tight">Explora nuestras líneas</h2>
            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="text-xs font-semibold underline"
              >
                Ver todas
              </button>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.slug;
              return (
                <button
                  key={`mkt-cat-${cat.id}`}
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? "all" : cat.slug)}
                  className={`group relative aspect-[16/9] overflow-hidden rounded-2xl border text-left transition ${
                    isSelected ? "ring-2 ring-offset-2" : "hover:shadow-lg"
                  }`}
                >
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{
                        background: `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white">
                    <div>
                      <p className="text-lg font-extrabold leading-tight">{cat.name}</p>
                      <p className="text-xs text-white/80">Toca para filtrar</p>
                    </div>
                    <span
                      className="rounded-full px-3 py-1 text-xs font-bold text-slate-950"
                      style={{ backgroundColor: "var(--tuna-accent)" }}
                    >
                      Explorar
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {layoutPreset === "VISUAL_CATEGORIES" && categories.length > 0 && (
        <section className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">Explora por categoría</h2>
            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="text-xs font-semibold underline"
              >
                Ver todas
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.slug;
              return (
                <button
                  key={`visual-cat-${cat.id}`}
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? "all" : cat.slug)}
                  className={`group overflow-hidden rounded-2xl border text-left transition ${
                    isSelected ? "ring-2 ring-offset-1" : "hover:shadow-md"
                  }`}
                  style={isSelected ? { borderColor: "var(--tuna-primary)" } : undefined}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center text-xl font-black text-white"
                        style={{
                          background: `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
                        }}
                      >
                        {cat.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="bg-white px-3 py-2.5 text-sm font-bold text-slate-900">
                    {cat.name}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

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
              <Card key={product.id} className={`flex flex-col overflow-hidden ${cardRadiusClass}`}>
                <Link href={`/${slug}/producto/${product.slug}`} className="block">
                  <div className={`${cardAspectClass} bg-slate-100`}>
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
