"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Box,
  Check,
  Crown,
  Eye,
  MessageCircle,
  Minus,
  MousePointerClick,
  Plus,
  Rotate3d,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
} from "lucide-react";
import {
  CameraPreset,
  Product3DKind,
  SneakerColorway,
  ThreeProductViewer,
} from "@/components/showcase-3d/three-product-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { TunoToast } from "@/components/ui/tuno-toast";

interface Product3DVariant {
  id: string;
  code: string;
  name: string;
  priceUsd: number;
  sneakerColorway?: SneakerColorway;
}

interface ShowcaseProduct3D {
  id: string;
  kind: Product3DKind;
  name: string;
  categorySlug: string;
  categoryName: string;
  badge: string;
  shortDesc: string;
  examineTip: string;
  specs: string[];
  variants: Product3DVariant[];
}

interface Cart3DItem {
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  code: string;
  unitPriceUsd: number;
  qty: number;
}

const DEMO_BCV_RATE = 68.45;

const CATEGORIES_3D = [
  { slug: "all", name: "Todos (4)" },
  { slug: "calzado", name: "Calzado & Moda" },
  { slug: "reposteria", name: "Repostería" },
  { slug: "tecnologia", name: "Telefonía Celular" },
  { slug: "audio", name: "Audio & Bodega" },
];

const SHOWCASE_PRODUCTS: ShowcaseProduct3D[] = [
  {
    id: "prod-3d-sneaker",
    kind: "sneaker",
    name: "Zapatos Deportivos Street Pro 3D",
    categorySlug: "calzado",
    categoryName: "Calzado & Moda",
    badge: "Escaneo 3D Real + 3 Colores",
    shortDesc:
      "Modelo 3D fotorrealista escaneado con texturas reales de malla tejida, gamuza, costuras, trenzas y suela de caucho labrada.",
    examineTip:
      "Cambia entre los 3 colores reales (Street, Midnight, Beach) y voltéalo boca abajo para ver cada costura y relieve de la suela.",
    specs: [
      "Texturas PBR fotorrealistas de tejido, gamuza y costuras reales",
      "3 combinaciones de color interactivas sobre el modelo 3D",
      "Suela inferior labrada visible al girar 360°",
    ],
    variants: [
      {
        id: "var-snk-street",
        code: "ZAP-3D-STR",
        name: "Color Street · Talla 42",
        priceUsd: 85,
        sneakerColorway: "street",
      },
      {
        id: "var-snk-midnight",
        code: "ZAP-3D-MID",
        name: "Color Midnight · Talla 42",
        priceUsd: 85,
        sneakerColorway: "midnight",
      },
      {
        id: "var-snk-beach",
        code: "ZAP-3D-BCH",
        name: "Color Beach · Talla 42",
        priceUsd: 89,
        sneakerColorway: "beach",
      },
    ],
  },
  {
    id: "prod-3d-cake",
    kind: "cake",
    name: "Torta Drip Ganache Mocha & Fresas 3D",
    categorySlug: "reposteria",
    categoryName: "Repostería",
    badge: "Ganache Brillante + Fresas",
    shortDesc:
      "Buttercream de chocolate mocha espátulado a mano, baño espejo de ganache oscuro con gotas reales, 10 rosetones de boquilla rizada, trozos de chocolate, bastones y fresas frescas.",
    examineTip:
      "Acércate con zoom y gírala 360° para ver el brillo líquido de cada gota de ganache, las estrías de los rosetones de manga pastelera, las semillas de las fresas y la bandeja plateada.",
    specs: [
      "Cobertura mocha espátulada + drip de ganache oscuro espejo",
      "10 rosetones rizados con virutas, trozos y bastones de chocolate",
      "Fresas frescas enteras y cortadas sobre base metálica plateada",
    ],
    variants: [
      { id: "var-cake-12", code: "TOR-3D-12P", name: "Mediana (12 porciones)", priceUsd: 42 },
      { id: "var-cake-20", code: "TOR-3D-20P", name: "Familiar (20 porciones)", priceUsd: 64 },
    ],
  },
  {
    id: "prod-3d-phone",
    kind: "phone",
    name: "Teléfono Celular Titanium Pro 5G 3D",
    categorySlug: "tecnologia",
    categoryName: "Telefonía Celular",
    badge: "Pantalla OLED + Triple Cámara",
    shortDesc:
      "Chasis de titanio cepillado, pantalla OLED activa sin bordes, módulo trasero de 3 lentes de zafiro con sensor LiDAR y USB-C.",
    examineTip:
      "Voltéalo hacia atrás para examinar el relieve de las 3 cámaras y hacia abajo para ver el puerto USB-C y altavoces.",
    specs: [
      "Chasis de titanio grado aeroespacial",
      "Isla trasera triple cámara + flash TrueTone + LiDAR",
      "Puerto inferior USB-C y botones laterales físicos",
    ],
    variants: [
      { id: "var-phn-256", code: "CEL-3D-256", name: "256 GB · Titanio", priceUsd: 899 },
      { id: "var-phn-512", code: "CEL-3D-512", name: "512 GB · Titanio", priceUsd: 1049 },
    ],
  },
  {
    id: "prod-3d-headphones",
    kind: "headphones",
    name: "Audífonos Studio Wireless ANC 3D",
    categorySlug: "audio",
    categoryName: "Audio & Bodega",
    badge: "Aluminio Anodizado",
    shortDesc:
      "Copas de aluminio anodizado teal con anillos dorados, almohadillas viscoelásticas y diadema ergonómica reforzada.",
    examineTip:
      "Inspecciona el interior de las almohadillas acústicas y las horquillas metálicas desde cualquier ángulo.",
    specs: [
      "Cancelación activa de ruido híbrida",
      "Copas de aluminio anodizado y cuero suave",
      "40 horas de batería continua",
    ],
    variants: [
      { id: "var-aud-std", code: "AUD-3D-01", name: "Edición Teal & Oro", priceUsd: 165 },
    ],
  },
];

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: "angle", label: "Ángulo 3D" },
  { id: "front", label: "Frontal" },
  { id: "back", label: "Trasera / Detalle" },
  { id: "top", label: "Superior" },
  { id: "bottom", label: "Inferior / Suela" },
];

function formatUsd(val: number) {
  return `$${val.toFixed(2)}`;
}

function formatBs(usdVal: number) {
  return `Bs. ${(usdVal * DEMO_BCV_RATE).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function Tienda3DShowcasePage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [showBs, setShowBs] = useState(true);

  // Selected variant per product
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() =>
    Object.fromEntries(SHOWCASE_PRODUCTS.map((p) => [p.id, p.variants[0].id]))
  );

  // Cart state
  const [cart, setCart] = useState<Cart3DItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastProduct, setToastProduct] = useState<string | null>(null);

  // Resident Evil-style 360° Examiner state
  const [examinedProduct, setExaminedProduct] = useState<ShowcaseProduct3D | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("angle");

  const filteredProducts = useMemo(() => {
    return SHOWCASE_PRODUCTS.filter((p) => {
      const matchCat = selectedCategory === "all" || p.categorySlug === selectedCategory;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [selectedCategory, query]);

  const totalItems = useMemo(
    () => cart.reduce((acc, item) => acc + item.qty, 0),
    [cart]
  );

  const subtotalUsd = useMemo(
    () => cart.reduce((acc, item) => acc + item.unitPriceUsd * item.qty, 0),
    [cart]
  );

  function getActiveVariant(product: ShowcaseProduct3D): Product3DVariant {
    const vid = selectedVariants[product.id];
    return product.variants.find((v) => v.id === vid) ?? product.variants[0];
  }

  function handleAddToCart(product: ShowcaseProduct3D) {
    const variant = getActiveVariant(product);
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productId: product.id,
          productName: product.name,
          variantName: variant.name,
          code: variant.code,
          unitPriceUsd: variant.priceUsd,
          qty: 1,
        },
      ];
    });

    setToastProduct(`${product.name} (${variant.name})`);
    window.setTimeout(() => {
      setToastProduct((curr) =>
        curr === `${product.name} (${variant.name})` ? null : curr
      );
    }, 2400);
  }

  function updateCartQty(variantId: string, nextQty: number) {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, qty: nextQty } : i))
    );
  }

  function openExaminer(product: ShowcaseProduct3D) {
    setCameraPreset("angle");
    setExaminedProduct(product);
  }

  const tunoWhatsappHref = `https://wa.me/${(
    process.env.NEXT_PUBLIC_TUNO_WHATSAPP || "584120000000"
  ).replace(/\D/g, "")}?text=${encodeURIComponent(
    "¡Hola Tuno! Vi la demo /tienda-3d y quiero cotizar una Tienda 3D Interactiva a la medida para mi negocio."
  )}`;

  const simulatedOrderText = useMemo(() => {
    if (cart.length === 0) return "";
    const lines = cart.map(
      (item) =>
        `• ${item.qty}x ${item.productName} (${item.variantName}) — ${formatUsd(
          item.unitPriceUsd * item.qty
        )}`
    );
    return `¡Hola Bodega 3D! Quiero confirmar este pedido:\n${lines.join(
      "\n"
    )}\nTotal: ${formatUsd(subtotalUsd)}${
      showBs ? ` (${formatBs(subtotalUsd)})` : ""
    }`;
  }, [cart, subtotalUsd, showBs]);

  return (
    <div
      className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
      style={
        {
          "--tuna-primary": "#0F766E",
          "--tuna-secondary": "#115E59",
          "--tuna-accent": "#F59E0B",
        } as React.CSSProperties
      }
    >
      {/* Top Showcase Ribbon */}
      <div className="border-b border-amber-400/30 bg-slate-950 px-4 py-2 text-center text-xs text-amber-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a TUNA
          </Link>
          <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
            <Crown className="h-3.5 w-3.5" />
            DEMO ESPECIAL · TIENDA EN 3D INTERACTIVA (ESTILO EXAMINADOR 360°)
          </span>
          <a
            href={tunoWhatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-extrabold text-slate-950 transition hover:bg-amber-300"
          >
            Solicitar para mi negocio
          </a>
        </div>
      </div>

      {/* Identical TUNA Storefront Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 text-slate-900 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight">
                  Bodega 3D · Showcase
                </span>
                <Badge className="hidden bg-teal-700 text-[10px] text-white sm:inline-flex">
                  360° WebGL
                </Badge>
              </div>
              <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                Misma experiencia rápida de tienda TUNA, ahora con inspección 3D real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBs((v) => !v)}
              className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:inline-flex"
              title="Alternar vista multimoneda (Venezuela / Internacional)"
            >
              {showBs ? `USD + Bs. (${DEMO_BCV_RATE})` : "Solo USD"}
            </button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCartOpen(true)}
              data-testid="cart-3d-trigger"
              className="relative flex items-center gap-2 border-slate-300 bg-white text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Carrito</span>
              {totalItems > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-xs font-bold text-white">
                  {totalItems}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Storefront Hero Banner */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-950 px-4 py-10 text-white sm:px-6 sm:py-14">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950">
              <Rotate3d className="h-3.5 w-3.5" />
              Inspección libre 360° estilo Videojuego
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
              Toca cualquier producto, gíralo por todos lados y cómpralo por WhatsApp.
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-slate-200 sm:text-base">
              Tus clientes pueden voltear unos zapatos para ver la suela, revisar una torta
              decorada por detrás o examinar las cámaras de un celular en 3D antes de agregarlo
              al carrito.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 font-semibold backdrop-blur">
                <MousePointerClick className="h-3.5 w-3.5 text-amber-300" />
                Haz clic en &ldquo;Examinar en 3D&rdquo; para abrir la cámara oscura 360°
              </span>
              {showBs && (
                <span className="rounded-full bg-teal-500/20 px-3.5 py-1.5 font-semibold text-teal-200">
                  Tasa BCV Demo: 1 USD = Bs. {DEMO_BCV_RATE.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <img
                  src="/brand/tuno-wave.jpg"
                  alt="Tuno presenta Tienda 3D"
                  className="h-12 w-12 rounded-full border-2 border-amber-400 bg-white object-cover"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Plantilla a la Medida
                  </p>
                  <p className="text-sm font-bold text-white">
                    ¿Vendes calzado, tortas o tecnología?
                  </p>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-slate-200">
                Modelamos tus productos estrella en 3D ligero y activamos esta vitrina exclusiva
                directamente en tu tienda TUNA.
              </p>
              <a
                href={tunoWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300"
              >
                <Crown className="h-4 w-4" />
                Cotizar mi Tienda 3D con Tuno
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Identical Storefront Filter & Search Bar */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES_3D.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-teal-700 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar zapato, torta, celular..."
              className="h-9 pl-9 text-xs"
            />
          </div>
        </div>

        {/* 3D Product Grid */}
        <div className="grid gap-6 sm:grid-cols-2">
          {filteredProducts.map((product) => {
            const activeVariant = getActiveVariant(product);
            return (
              <Card
                key={product.id}
                data-testid={`card-3d-${product.kind}`}
                className="group overflow-hidden border-slate-200 bg-white transition hover:border-teal-600/60 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Fast Studio Preview Image inside the Storefront Card (3D loads on demand) */}
                <div
                  onClick={() => openExaminer(product)}
                  className="relative h-72 w-full cursor-pointer overflow-hidden bg-[radial-gradient(circle_at_center,_#1e293b_0%,_#0f172a_65%,_#020617_100%)]"
                >
                  <img
                    src={`/models/previews/${product.kind}.jpg`}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-bold text-teal-300 backdrop-blur">
                      <Box className="h-3 w-3" />
                      3D EN VIVO
                    </span>
                    <span className="rounded-full bg-amber-400/95 px-2.5 py-1 text-[11px] font-extrabold text-slate-950">
                      {product.badge}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openExaminer(product)}
                    data-testid={`examine-3d-${product.kind}`}
                    className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-teal-400/50 bg-slate-950/85 px-3.5 py-2 text-xs font-bold text-white shadow-lg backdrop-blur transition hover:scale-105 hover:border-amber-400 hover:bg-teal-900"
                  >
                    <Rotate3d className="h-4 w-4 text-amber-300" />
                    Examinar en 3D (360°)
                  </button>
                </div>

                <CardContent className="space-y-4 p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                        {product.categoryName}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        Código: {activeVariant.code}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                      {product.name}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {product.shortDesc}
                    </p>
                  </div>

                  {/* Variants selector (Tallas / Porciones / Capacidad) */}
                  {product.variants.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {product.variants.map((v) => {
                        const selected = v.id === activeVariant.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              setSelectedVariants((prev) => ({
                                ...prev,
                                [product.id]: v.id,
                              }))
                            }
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                              selected
                                ? "border-teal-700 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {v.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Price + Actions */}
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div>
                      <div className="text-xl font-black text-slate-900 dark:text-white">
                        {formatUsd(activeVariant.priceUsd)}
                      </div>
                      {showBs && (
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {formatBs(activeVariant.priceUsd)}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openExaminer(product)}
                        className="border-slate-300 text-xs font-bold dark:border-slate-700"
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Inspeccionar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleAddToCart(product)}
                        data-testid={`add-cart-${product.kind}`}
                        className="bg-teal-700 text-xs font-bold text-white hover:bg-teal-800"
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" />
                        Agregar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Pitch Banner for Store Owners */}
        <section className="mt-12 rounded-3xl border-2 border-amber-400/70 bg-gradient-to-r from-slate-950 via-slate-900 to-teal-950 p-6 text-white shadow-xl sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950">
                <Sparkles className="h-3.5 w-3.5" />
                EXCLUSIVO EN PLANTILLA A LA MEDIDA
              </div>
              <h3 className="text-2xl font-black sm:text-3xl">
                Imagina tu catálogo estrella en 3D interactivo.
              </h3>
              <p className="text-sm text-slate-300">
                Conservas todo el poder de TUNA (Buzón editable, control de inventario, tasa BCV
                automática, comprobantes PDF y pedidos directos a WhatsApp), sumando una vitrina
                3D inolvidable que multiplica la confianza de compra.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <a
                href={tunoWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
              >
                <MessageCircle className="h-4 w-4" />
                Hablar con Tuno por WhatsApp
              </a>
              <Link
                href="/crear-tienda"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
              >
                Crear tienda estándar gratis
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Identical TUNA Storefront Footer with Tuno */}
      <footer className="border-t border-slate-200 bg-white/80 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4">
          <div className="group inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-xs transition hover:border-teal-600/40 dark:border-slate-800 dark:bg-slate-900">
            <img
              src="/brand/tuno-wave.jpg"
              alt="Tuno mascota de TUNA"
              className="h-8 w-8 rounded-full border border-teal-600/20 bg-white object-cover transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
            />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Bodega 3D · Vitrina Oficial de Demostración
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Impulsado por <strong className="text-teal-700 dark:text-teal-400">TUNA</strong> ·
                ¡Gira cada producto en 360°!
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Resident Evil-Style 360° Item Examiner Modal */}
      <Dialog
        open={examinedProduct !== null}
        onOpenChange={(open) => {
          if (!open) setExaminedProduct(null);
        }}
      >
        <DialogContent className="max-w-4xl overflow-hidden border-slate-800 bg-slate-950 p-0 text-white sm:rounded-2xl">
          {examinedProduct && (
            <div className="grid lg:grid-cols-12">
              {/* Left 360° Dark Inspection Chamber — Centered Dedicated Stage */}
              <div className="relative flex h-[400px] flex-col justify-between bg-[radial-gradient(ellipse_at_center,_#163038_0%,_#090e17_60%,_#020409_100%)] p-3.5 sm:h-[500px] lg:col-span-7">
                {/* HUD Corner Reticles (Resident Evil Inventory Examine Vibe) */}
                <span className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-teal-400/60" />
                <span className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-teal-400/60" />
                <span className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-teal-400/60" />
                <span className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 border-r-2 border-b-2 border-teal-400/60" />

                <div className="z-10 flex shrink-0 items-center justify-between gap-2 px-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-black/60 px-3 py-1 text-[11px] font-bold tracking-wider text-teal-300 uppercase backdrop-blur">
                    <Rotate3d className="h-3.5 w-3.5 text-amber-300" />
                    Cámara Examinadora 360°
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-300 backdrop-blur">
                    Arrastra para girar · Rueda para zoom
                  </span>
                </div>

                {/* Unobstructed Centered Interactive TrackballControls 3D Canvas */}
                <div className="relative my-1 min-h-0 flex-1">
                  <ThreeProductViewer
                    key={examinedProduct.id}
                    kind={examinedProduct.kind}
                    mode="examiner"
                    cameraPreset={cameraPreset}
                    sneakerColorway={
                      getActiveVariant(examinedProduct).sneakerColorway ?? "street"
                    }
                  />
                </div>

                {/* Quick Angle Preset Bar */}
                <div className="z-10 flex shrink-0 flex-wrap items-center justify-center gap-1.5">
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setCameraPreset(preset.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition backdrop-blur ${
                        cameraPreset === preset.id
                          ? "bg-amber-400 text-slate-950 shadow-sm"
                          : "border border-white/15 bg-black/60 text-slate-200 hover:border-teal-400/50 hover:text-white"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Product Details & Add to Cart Panel */}
              <div className="flex flex-col justify-between space-y-5 border-t border-slate-800 bg-slate-900/95 p-6 lg:col-span-5 lg:border-t-0 lg:border-l">
                <div className="space-y-4">
                  <DialogHeader>
                    <div className="text-[11px] font-bold tracking-widest text-teal-400 uppercase">
                      {examinedProduct.categoryName} · {getActiveVariant(examinedProduct).code}
                    </div>
                    <DialogTitle className="text-xl font-black text-white">
                      {examinedProduct.name}
                    </DialogTitle>
                  </DialogHeader>

                  <p className="text-xs leading-relaxed text-slate-300">
                    {examinedProduct.shortDesc}
                  </p>

                  <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                    <strong className="block font-bold text-amber-300">
                      Detalle 360° para probar:
                    </strong>
                    {examinedProduct.examineTip}
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {examinedProduct.specs.map((sp) => (
                      <li key={sp} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />
                        <span>{sp}</span>
                      </li>
                    ))}
                  </ul>

                  {examinedProduct.variants.length > 1 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        Selecciona variante / tamaño
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {examinedProduct.variants.map((v) => {
                          const selected =
                            v.id === getActiveVariant(examinedProduct).id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() =>
                                setSelectedVariants((prev) => ({
                                  ...prev,
                                  [examinedProduct.id]: v.id,
                                }))
                              }
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                                selected
                                  ? "border-amber-400 bg-amber-400 text-slate-950"
                                  : "border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500"
                              }`}
                            >
                              {v.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t border-slate-800 pt-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-2xl font-black text-white">
                        {formatUsd(getActiveVariant(examinedProduct).priceUsd)}
                      </div>
                      {showBs && (
                        <div className="text-xs font-semibold text-teal-300">
                          {formatBs(getActiveVariant(examinedProduct).priceUsd)}
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-400">
                      ● Disponible en stock
                    </span>
                  </div>

                  <Button
                    type="button"
                    onClick={() => handleAddToCart(examinedProduct)}
                    data-testid="examiner-add-to-cart"
                    className="w-full bg-teal-600 py-5 text-sm font-extrabold text-white hover:bg-teal-500"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Agregar al carrito
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Identical TUNA Cart Dialog with WhatsApp Checkout Simulation */}
      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tu carrito 3D ({totalItems})</DialogTitle>
          </DialogHeader>

          {cart.length === 0 ? (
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
                  Examina un producto en 3D y agrégalo para probar el pedido por WhatsApp.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{item.productName}</div>
                      <div className="truncate text-xs text-slate-500">
                        {item.variantName} · {item.code}
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-teal-700 dark:text-teal-400">
                        {formatUsd(item.unitPriceUsd * item.qty)}
                        {showBs && (
                          <span className="ml-1.5 text-xs font-normal text-slate-500">
                            ({formatBs(item.unitPriceUsd * item.qty)})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => updateCartQty(item.variantId, item.qty - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-6 text-center text-xs font-bold">{item.qty}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => updateCartQty(item.variantId, item.qty + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 text-red-600 hover:bg-red-50"
                        onClick={() => updateCartQty(item.variantId, 0)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between text-sm font-extrabold">
                  <span>Total estimado</span>
                  <span>{formatUsd(subtotalUsd)}</span>
                </div>
                {showBs && (
                  <div className="mt-0.5 flex items-center justify-between text-xs text-slate-500">
                    <span>Equivalente BCV ({DEMO_BCV_RATE})</span>
                    <span>{formatBs(subtotalUsd)}</span>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-[11px] text-emerald-950 dark:text-emerald-200">
                <p className="font-bold">Vista previa del ticket hacia WhatsApp:</p>
                <pre className="mt-1.5 font-sans whitespace-pre-wrap opacity-90">
                  {simulatedOrderText}
                </pre>
              </div>

              <a
                href={tunoWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-teal-800"
              >
                <Crown className="h-4 w-4 text-amber-300" />
                Quiero activar esta Tienda 3D en mi negocio
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Tuno Animated Toast on Add to Cart */}
      <TunoToast
        visible={toastProduct !== null}
        title="¡Agregado al carrito 3D!"
        subtitle={toastProduct ?? undefined}
        pose="celebrate"
      />
    </div>
  );
}
