"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FileText,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

const CURRENCY_DEMOS = [
  {
    code: "VE",
    flag: "🇻🇪",
    label: "Venezuela",
    badge: "USD + Bs. (Tasa BCV auto)",
    items: [
      { name: "Torta Tres Leches (8-10p)", primary: "$18.00", secondary: "Bs. 1.026,00" },
      { name: "Caja 6 Cupcakes Surtidos", primary: "$10.00", secondary: "Bs. 570,00" },
      { name: "Chupeta Fresa Clásica", primary: "$0.50", secondary: "Bs. 28,50" },
    ],
  },
  {
    code: "MX",
    flag: "🇲🇽",
    label: "México",
    badge: "Pesos Mexicanos (MXN)",
    items: [
      { name: "Pastel Tres Leches (8-10p)", primary: "$380.00 MXN", secondary: "Moneda única limpia" },
      { name: "Caja 6 Cupcakes Surtidos", primary: "$220.00 MXN", secondary: "Moneda única limpia" },
      { name: "Paleta Fresa Clásica", primary: "$12.00 MXN", secondary: "Moneda única limpia" },
    ],
  },
  {
    code: "US",
    flag: "🇺🇸",
    label: "EE.UU.",
    badge: "Dólares (USD)",
    items: [
      { name: "Artisan Tres Leches Cake", primary: "$32.00", secondary: "USD · Checkout rápido" },
      { name: "Box of 6 Cupcakes", primary: "$18.00", secondary: "USD · Checkout rápido" },
      { name: "Classic Strawberry Pop", primary: "$1.50", secondary: "USD · Checkout rápido" },
    ],
  },
  {
    code: "ES",
    flag: "🇪🇸",
    label: "Europa",
    badge: "Euros (EUR)",
    items: [
      { name: "Tarta Tres Leches Artesanal", primary: "€26.00", secondary: "EUR · IVA configurable" },
      { name: "Caja 6 Cupcakes Surtidos", primary: "€15.00", secondary: "EUR · IVA configurable" },
      { name: "Piruleta Fresa Clásica", primary: "€1.20", secondary: "EUR · IVA configurable" },
    ],
  },
] as const;

export function LiveMultiCurrencyDemo({ dark = false }: { dark?: boolean }) {
  const [selected, setSelected] = useState<(typeof CURRENCY_DEMOS)[number]["code"]>("VE");
  const current = CURRENCY_DEMOS.find((c) => c.code === selected) ?? CURRENCY_DEMOS[0];

  return (
    <div
      className={`rounded-2xl border p-5 transition ${
        dark
          ? "border-white/10 bg-white/[0.04] text-white"
          : "border-black/10 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#181A20] dark:text-white"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider opacity-60">
          Prueba en vivo · Multi-Moneda
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            dark ? "bg-teal-500/20 text-teal-300" : "bg-teal-50 text-teal-800"
          }`}
        >
          {current.badge}
        </span>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {CURRENCY_DEMOS.map((c) => {
          const active = c.code === selected;
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => setSelected(c.code)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? dark
                    ? "bg-white text-black"
                    : "bg-neutral-900 text-white"
                  : dark
                    ? "bg-white/10 text-neutral-300 hover:bg-white/20"
                    : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/20"
              }`}
            >
              {c.flag} {c.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        {current.items.map((item) => (
          <div
            key={item.name}
            className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 ${
              dark ? "bg-white/[0.05]" : "bg-neutral-50 dark:bg-white/[0.05]"
            }`}
          >
            <span className="text-sm font-medium">{item.name}</span>
            <div className="text-right">
              <div className="text-sm font-bold">{item.primary}</div>
              <div className="text-[11px] opacity-60">{item.secondary}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveInboxEditDemo({ dark = false }: { dark?: boolean }) {
  const [qty, setQty] = useState(3);
  const unitPrice = 0.5;
  const bcvRate = 57;
  const totalUsd = qty * unitPrice + 2.2;
  const totalBs = totalUsd * bcvRate;

  return (
    <div
      className={`rounded-2xl border p-5 ${
        dark
          ? "border-white/10 bg-white/[0.04] text-white"
          : "border-black/10 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#181A20] dark:text-white"
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
            Buzón Inteligente · Ticket #0428
          </div>
          <div className="text-sm font-bold">Ajusta antes de descontar stock</div>
        </div>
        <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
          Por confirmar
        </span>
      </div>

      <div
        className={`mb-3 flex items-center justify-between rounded-xl p-3 ${
          dark ? "bg-white/[0.06]" : "bg-neutral-50 dark:bg-white/[0.06]"
        }`}
      >
        <div>
          <div className="text-sm font-semibold">Chupeta Fresa Clásica</div>
          <div className="text-xs opacity-65">
            Pedido original: <strong>5</strong> · Confirmado ahora: <strong>{qty}</strong>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(0, q - 1))}
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
              dark
                ? "border-white/15 bg-white/10 hover:bg-white/20"
                : "border-neutral-300 bg-white hover:bg-neutral-100"
            }`}
            aria-label="Disminuir cantidad"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-6 text-center text-sm font-bold">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(10, q + 1))}
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
              dark
                ? "border-white/15 bg-white/10 hover:bg-white/20"
                : "border-neutral-300 bg-white hover:bg-neutral-100"
            }`}
            aria-label="Aumentar cantidad"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        className={`mb-3 flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
          dark ? "bg-white/[0.04]" : "bg-neutral-50/70 dark:bg-white/[0.04]"
        }`}
      >
        <span>1x Refresco 2L</span>
        <span className="font-semibold">$2.20</span>
      </div>

      <div className="flex items-center justify-between border-t border-current/10 pt-3">
        <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          <span>Descuenta {qty} del stock al confirmar</span>
        </div>
        <div className="text-right">
          <div className="text-base font-extrabold">${totalUsd.toFixed(2)}</div>
          <div className="text-[11px] opacity-65">Bs. {totalBs.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
}

export function LivePhoneMockup({ dark = false }: { dark?: boolean }) {
  const [cartCount, setCartCount] = useState(2);

  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div
        className={`rounded-[2.4rem] border-[6px] p-3 shadow-2xl ${
          dark
            ? "border-neutral-800 bg-neutral-950 text-white"
            : "border-neutral-900 bg-white text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
        }`}
      >
        <div className="mx-auto mb-3 h-5 w-24 rounded-full bg-neutral-900/90 dark:bg-neutral-800" />
        <div className="flex items-center justify-between px-1 pb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-600 text-[10px] font-bold text-white">
              LS
            </span>
            <span className="text-xs font-bold">La Esquina del Sabor</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">
            <ShoppingBag className="h-3 w-3" /> {cartCount}
          </span>
        </div>

        <div className="mb-3 rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-800 p-3.5 text-white">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-100">
            Tasa BCV · 1 USD = Bs. 57,00
          </div>
          <div className="mt-1 text-sm font-bold leading-snug">
            Pide hoy y recíbelo caliente en 25 min
          </div>
        </div>

        <div className="space-y-2">
          {[
            { name: "Combo Perro + Refresco", usd: "$4.50", bs: "Bs. 256,50" },
            { name: "Torta Chocolate Porción", usd: "$3.00", bs: "Bs. 171,00" },
          ].map((item) => (
            <div
              key={item.name}
              className={`flex items-center justify-between rounded-xl border p-2.5 ${
                dark
                  ? "border-white/10 bg-white/5 text-white"
                  : "border-neutral-200 bg-neutral-50 text-neutral-900 dark:border-white/10 dark:bg-white/5 dark:text-white"
              }`}
            >
              <div>
                <div className="text-xs font-semibold">{item.name}</div>
                <div className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                  {item.usd}{" "}
                  <span className="font-normal opacity-60">· {item.bs}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartCount((c) => c + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white transition hover:scale-105 active:scale-95"
                aria-label={`Agregar ${item.name}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white">
          <MessageCircle className="h-3.5 w-3.5" />
          Enviar pedido #0428 por WhatsApp
        </div>
      </div>

      <div className="absolute -right-4 -top-4 hidden rounded-2xl border border-black/10 bg-white px-3 py-2 text-xs text-neutral-900 shadow-xl dark:border-white/15 dark:bg-neutral-900 dark:text-white sm:flex sm:items-center sm:gap-2">
        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        <div>
          <div className="font-bold">Ticket #0428 recibido</div>
          <div className="text-[10px] text-neutral-500 dark:text-neutral-300">
            Listo para confirmar + PDF
          </div>
        </div>
      </div>

      <div className="absolute -bottom-3 -left-4 hidden rounded-xl border border-black/10 bg-amber-300 px-3 py-1.5 text-[11px] font-extrabold text-neutral-950 shadow-lg sm:flex sm:items-center sm:gap-1.5">
        <FileText className="h-3.5 w-3.5" />
        Nota de entrega PDF en 1 clic
      </div>
    </div>
  );
}

const RUBROS = [
  {
    id: "general",
    label: "Tienda General",
    color: "#0F766E",
    cats: ["Snacks y Dulces", "Bebidas", "Despensa", "Limpieza"],
    highlight: "Ideal para abastos, bodegones y minimarkets con cientos de SKU y carga masiva Excel/CSV.",
  },
  {
    id: "reposteria",
    label: "Repostería",
    color: "#9D174D",
    cats: ["Tortas y Pasteles", "Cupcakes", "Cajas de Regalo", "Personalizados"],
    highlight: "Variantes por porciones, sabor y fecha de entrega sin perder notas del cliente.",
  },
  {
    id: "ropa",
    label: "Ropa y Moda",
    color: "#18181B",
    cats: ["Camisas", "Pantalones", "Calzado", "Accesorios"],
    highlight: "Variantes de talla y color con fotos WebP ultrarrápidas que cargan al instante en 4G.",
  },
  {
    id: "cero",
    label: "Desde Cero",
    color: "#0369A1",
    cats: ["100% Personalizable", "Sin límites", "Tus reglas"],
    highlight: "Ignora todas las plantillas y arma tu estructura exacta desde un lienzo en blanco.",
  },
] as const;

export function LiveRubroTabs({ dark = false }: { dark?: boolean }) {
  const [active, setActive] = useState<(typeof RUBROS)[number]["id"]>("general");
  const current = RUBROS.find((r) => r.id === active) ?? RUBROS[0];

  return (
    <div
      className={`rounded-2xl border p-6 ${
        dark
          ? "border-white/10 bg-white/[0.04] text-white"
          : "border-black/10 bg-white text-neutral-900 dark:border-white/10 dark:bg-[#181A20] dark:text-white"
      }`}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {RUBROS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setActive(r.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              active === r.id
                ? "text-white shadow-sm"
                : dark
                  ? "bg-white/10 text-neutral-300 hover:bg-white/15"
                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
            }`}
            style={active === r.id ? { backgroundColor: r.color } : undefined}
          >
            {r.label}
          </button>
        ))}
      </div>

      <p className="font-apple-body mb-4 text-sm opacity-80">{current.highlight}</p>

      <div className="flex flex-wrap gap-2">
        {current.cats.map((c) => (
          <span
            key={c}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium ${
              dark ? "bg-white/10 text-neutral-200" : "bg-neutral-100 text-neutral-800"
            }`}
          >
            <Sparkles className="h-3 w-3 opacity-60" />
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}
