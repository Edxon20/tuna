"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Currency } from "@prisma/client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LayoutGrid, Plus, Rotate3d, Search, ShoppingCart, Sparkles } from "lucide-react";
import {
  CameraPreset,
  ThreeProductViewer,
} from "@/components/showcase-3d/three-product-viewer";
import { useCart } from "@/components/storefront/cart-provider";
import { PriceDisplay } from "@/components/storefront/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { TunoToast } from "@/components/ui/tuno-toast";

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
  model3dUrl?: string | null;
  isPremium3d?: boolean;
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
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [addedId, setAddedId] = useState<string | null>(null);
  const [addedToastName, setAddedToastName] = useState<string | null>(null);
  const [examinedProduct, setExaminedProduct] = useState<CatalogProduct | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("angle");
  const productsSectionRef = useRef<HTMLDivElement | null>(null);
  const catalogRootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = catalogRootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-gsap-card]", root);
      if (cards.length === 0) return;

      ScrollTrigger.batch(cards, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => {
          gsap.fromTo(
            batch,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.42,
              stagger: 0.045,
              ease: "power2.out",
              clearProps: "transform,opacity",
            }
          );
        },
      });
    }, catalogRootRef);

    return () => ctx.revert();
  }, [selectedCategory, layoutPreset, query, products.length]);

  const selectCategoryAndScroll = useCallback((catSlug: string) => {
    setSelectedCategory(catSlug);
    window.setTimeout(() => {
      const el = productsSectionRef.current;
      if (!el) return;
      const headerOffset = 112;
      const targetY = Math.max(
        0,
        el.getBoundingClientRect().top + window.scrollY - headerOffset
      );
      const startY = window.scrollY;
      const diff = targetY - startY;
      if (Math.abs(diff) < 4) return;
      const duration = 520;
      const startTime = performance.now();
      const easeInOutCubic = (t: number) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      function step(now: number) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        window.scrollTo(0, startY + diff * easeInOutCubic(progress));
        if (progress < 1) {
          requestAnimationFrame(step);
        }
      }
      requestAnimationFrame(step);
    }, 50);
  }, []);

  useEffect(() => {
    function onSelectCategory(e: Event) {
      const custom = e as CustomEvent<{ slug?: string }>;
      const targetSlug = custom.detail?.slug ?? "all";
      selectCategoryAndScroll(targetSlug);
    }
    window.addEventListener("tuna:select-category", onSelectCategory);
    return () => window.removeEventListener("tuna:select-category", onSelectCategory);
  }, [selectCategoryAndScroll]);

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
    setAddedToastName(product.name);
    setTimeout(() => setAddedId((curr) => (curr === product.id ? null : curr)), 1200);
    setTimeout(() => setAddedToastName((curr) => (curr === product.name ? null : curr)), 1800);
  }

  const cardAspectClass = templatePreset === "ROPA" ? "aspect-[3/4]" : "aspect-[4/3]";
  const cardRadiusClass =
    templatePreset === "PASTELERIA"
      ? "rounded-3xl"
      : templatePreset === "MINIMAL"
        ? "rounded-none border-neutral-200"
        : "rounded-xl";

  if (layoutPreset === "HERO_TAGS") {
    return (
      <div ref={catalogRootRef} id="catalogo" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div
          ref={productsSectionRef}
          id="productos-lista"
          className="mb-8 flex scroll-mt-28 flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
        >
          <div className="flex items-center gap-5 overflow-x-auto text-sm">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`shrink-0 border-b-2 pb-2 font-semibold transition ${
                selectedCategory === "all"
                  ? "border-slate-900 text-slate-900 dark:border-white dark:text-white"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400"
              }`}
            >
              Todo
            </button>
            {categories.map((cat) => (
              <button
                key={`ed-${cat.id}`}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`shrink-0 border-b-2 pb-2 font-semibold transition ${
                  selectedCategory === cat.slug
                    ? "border-slate-900 text-slate-900 dark:border-white dark:text-white"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar en galería..."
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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((product) => {
              const firstVariant = product.variants[0];
              if (!firstVariant) return null;
              return (
                <div key={product.id} className="group flex flex-col">
                  <Link
                    href={`/${slug}/producto/${product.slug}`}
                    className="block overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden">
                      {product.primaryMediaAsset ? (
                        <img
                          src={product.primaryMediaAsset.thumbUrl}
                          alt={product.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          Sin imagen
                        </div>
                      )}
                    </div>
                  </Link>
                  <div className="mt-3 flex items-start justify-between gap-3 px-1">
                    <div className="min-w-0">
                      {product.category && (
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {product.category.name}
                        </p>
                      )}
                      <Link
                        href={`/${slug}/producto/${product.slug}`}
                        className="mt-0.5 block truncate text-base font-bold hover:underline"
                      >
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
                    {product.variants.length > 1 ? (
                      <Link href={`/${slug}/producto/${product.slug}`}>
                        <Button size="sm" variant="outline" className="rounded-full">
                          Elegir
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        className="shrink-0 rounded-full text-white"
                        style={{ backgroundColor: "var(--tuna-primary)" }}
                        onClick={() => handleQuickAdd(product)}
                      >
                        {addedId === product.id ? "¡Listo!" : "Agregar"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={catalogRootRef} id="catalogo" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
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
                  onClick={() =>
                    selectCategoryAndScroll(isSelected ? "all" : cat.slug)
                  }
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
                  onClick={() =>
                    selectCategoryAndScroll(isSelected ? "all" : cat.slug)
                  }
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

      <div
        ref={productsSectionRef}
        id="productos-lista"
        className="mb-6 flex scroll-mt-28 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center rounded-full px-4 py-1.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--tuna-primary)" }}
          >
            {selectedCategory === "all"
              ? "Todos"
              : categories.find((c) => c.slug === selectedCategory)?.name ?? "Categoría"}
          </span>
          {selectedCategory !== "all" && (
            <button
              type="button"
              onClick={() => selectCategoryAndScroll("all")}
              className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Ver todos
            </button>
          )}
          {categories.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setCategoriesModalOpen(true)}
            >
              <LayoutGrid className="mr-1.5 h-3.5 w-3.5" />
              Ver otras categorías
            </Button>
          )}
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
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-white py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <img
            src="/brand/tuno-curious.jpg"
            alt="Tuno sin resultados"
            className="h-20 w-20 rounded-full border border-slate-200 bg-white object-cover shadow-xs dark:border-slate-700"
          />
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              ¡Ups! Tuno no encontró productos aquí
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Prueba con otra palabra o selecciona otra categoría.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((product) => {
            const firstVariant = product.variants[0];
            if (!firstVariant) return null;
            return (
              <Card key={product.id} data-gsap-card className={`flex flex-col overflow-hidden ${cardRadiusClass}`}>
                <div className="relative">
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
                  {product.model3dUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCameraPreset("angle");
                        setExaminedProduct(product);
                      }}
                      className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full border border-amber-400/70 bg-slate-950/85 px-2.5 py-1 text-[11px] font-bold text-amber-300 shadow-md backdrop-blur transition hover:scale-105 hover:bg-teal-900 hover:text-white"
                    >
                      <Rotate3d className="h-3.5 w-3.5" />
                      Examinar 3D
                    </button>
                  )}
                </div>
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

      <Dialog open={categoriesModalOpen} onOpenChange={setCategoriesModalOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Selecciona una categoría</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setCategoriesModalOpen(false);
                selectCategoryAndScroll("all");
              }}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                selectedCategory === "all"
                  ? "border-teal-700 bg-teal-50 ring-1 ring-teal-700 dark:bg-teal-950/50"
                  : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
              }`}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: "var(--tuna-primary)" }}
              >
                TODO
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Todos los productos
              </span>
            </button>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.slug;
              return (
                <button
                  key={`modal-cat-${cat.id}`}
                  type="button"
                  onClick={() => {
                    setCategoriesModalOpen(false);
                    selectCategoryAndScroll(cat.slug);
                  }}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-teal-700 bg-teal-50 ring-1 ring-teal-700 dark:bg-teal-950/50"
                      : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  }`}
                >
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                      style={{
                        background: `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
                      }}
                    >
                      {cat.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={examinedProduct !== null}
        onOpenChange={(open) => {
          if (!open) setExaminedProduct(null);
        }}
      >
        <DialogContent className="max-w-3xl overflow-hidden border-slate-800 bg-slate-950 p-0 text-white sm:rounded-2xl">
          {examinedProduct && examinedProduct.model3dUrl && (
            <div className="grid sm:grid-cols-12">
              <div className="relative flex h-[340px] flex-col justify-between bg-[radial-gradient(ellipse_at_center,_#163038_0%,_#090e17_60%,_#020409_100%)] p-3 sm:col-span-7 sm:h-[430px]">
                <div className="z-10 flex flex-wrap items-center gap-2 pr-8">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-black/60 px-2.5 py-1 text-[10px] font-bold tracking-wider text-teal-300 uppercase">
                    <Rotate3d className="h-3.5 w-3.5 text-amber-300" />
                    Vista 3D 360°
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-slate-300">
                    Arrastra para girar · Zoom con rueda
                  </span>
                </div>
                <div className="relative my-1 min-h-0 flex-1">
                  <ThreeProductViewer
                    key={examinedProduct.id}
                    modelSource={examinedProduct.model3dUrl}
                    mode="examiner"
                    cameraPreset={cameraPreset}
                  />
                </div>
                <div className="z-10 flex flex-wrap justify-center gap-1.5">
                  {(
                    [
                      { id: "angle", label: "Ángulo 3D" },
                      { id: "front", label: "Frontal" },
                      { id: "back", label: "Trasera" },
                      { id: "top", label: "Superior" },
                      { id: "bottom", label: "Inferior" },
                    ] as Array<{ id: CameraPreset; label: string }>
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setCameraPreset(p.id)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                        cameraPreset === p.id
                          ? "bg-amber-400 text-slate-950"
                          : "border border-white/15 bg-black/60 text-slate-200 hover:text-white"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col justify-between space-y-4 border-t border-slate-800 bg-slate-900/95 p-5 sm:col-span-5 sm:border-t-0 sm:border-l">
                <div className="space-y-3">
                  <DialogHeader>
                    <DialogTitle className="text-lg font-black text-white">
                      {examinedProduct.name}
                    </DialogTitle>
                  </DialogHeader>
                  {examinedProduct.description && (
                    <p className="text-xs leading-relaxed text-slate-300">
                      {examinedProduct.description}
                    </p>
                  )}
                </div>
                {examinedProduct.variants[0] && (
                  <div className="space-y-3 border-t border-slate-800 pt-3">
                    <PriceDisplay
                      amount={examinedProduct.variants[0].price}
                      currency={currency}
                      secondaryCurrency={secondaryCurrency}
                      exchangeRate={exchangeRate}
                      className="text-white"
                    />
                    <Button
                      type="button"
                      onClick={() => {
                        handleQuickAdd(examinedProduct);
                        setExaminedProduct(null);
                      }}
                      className="w-full bg-teal-600 font-bold text-white hover:bg-teal-500"
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      Agregar al carrito
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TunoToast
        visible={Boolean(addedToastName)}
        title="¡Agregado al carrito!"
        subtitle={addedToastName ?? undefined}
        pose="celebrate"
      />
    </div>
  );
}
