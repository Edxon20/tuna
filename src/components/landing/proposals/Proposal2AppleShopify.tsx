"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Globe2, Store } from "lucide-react";
import {
  LiveInboxEditDemo,
  LiveMultiCurrencyDemo,
  LivePhoneMockup,
  LiveRubroTabs,
} from "@/components/landing/interactive-widgets";

export function Proposal2AppleShopify() {
  return (
    <div className="min-h-screen bg-white text-[#1D1D1F]">
      {/* Apple-thin Navigation */}
      <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D1D1F] text-white">
              <Store className="h-4 w-4" />
            </span>
            <span className="text-lg font-bold">TUNA</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-xs font-medium text-neutral-600 hover:text-black">
              Iniciar sesión
            </Link>
            <Link
              href="/crear-tienda"
              className="rounded-full bg-[#0071E3] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0077ED]"
            >
              Empezar gratis
            </Link>
          </div>
        </div>
      </header>

      {/* Keynote Hero */}
      <section className="mx-auto max-w-5xl px-6 pb-16 pt-16 text-center md:pt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
          TUNA Commerce · LATAM · EE.UU. · Europa
        </p>
        <h1 className="font-apple-display mx-auto mt-4 max-w-4xl text-5xl font-bold text-[#1D1D1F] sm:text-7xl">
          Tu tienda profesional.
          <span className="block text-neutral-400">Lista en dos minutos.</span>
        </h1>
        <p className="font-apple-body mx-auto mt-6 max-w-2xl text-xl text-[#6E6E73]">
          Catálogo ultrarrápido, pedidos directos a tu WhatsApp, precios multi-moneda con tasa BCV
          automática y comprobantes PDF. Diseñado para vender sin fricción.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/crear-tienda"
            className="inline-flex items-center gap-2 rounded-full bg-[#1D1D1F] px-8 py-4 text-base font-semibold text-white transition hover:bg-neutral-800"
          >
            Crear mi tienda · 33 días gratis
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-7 py-4 text-base font-semibold text-[#1D1D1F] transition hover:bg-neutral-200"
          >
            Entrar a mi panel
          </Link>
        </div>
      </section>

      {/* Product Stage */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="rounded-[2.25rem] bg-[#F5F5F7] p-8 md:p-14">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <LivePhoneMockup />
            </div>
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 shadow-xs">
                <Globe2 className="h-4 w-4 text-teal-700" />
                Autoridad visual de Shopify. Simplicidad para tu día a día.
              </div>
              <h2 className="font-apple-display text-3xl font-bold sm:text-4xl">
                Cada detalle pensado para cerrar la venta desde el teléfono.
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { k: "0%", v: "Comisión por cada venta realizada" },
                  { k: "33 días", v: "Prueba completa sin tarjeta de crédito" },
                  { k: "WebP", v: "Compresión automática de imágenes" },
                  { k: "5 → 3", v: "Edición de pedidos sin dañar el stock" },
                ].map((stat) => (
                  <div key={stat.k} className="rounded-2xl bg-white p-5">
                    <div className="font-apple-display text-3xl font-bold text-[#1D1D1F]">
                      {stat.k}
                    </div>
                    <div className="mt-1 text-xs text-[#6E6E73]">{stat.v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Apple Bento Grid */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-10">
          <h2 className="font-apple-display text-3xl font-bold sm:text-5xl">
            Potencia real. Cero ruido.
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-[2rem] bg-[#F5F5F7] p-7 lg:col-span-7">
            <h3 className="font-apple-display mb-2 text-2xl font-bold">
              Multi-Moneda sin dolores de cabeza
            </h3>
            <p className="font-apple-body mb-5 text-sm text-[#6E6E73]">
              México en MXN limpio, Venezuela en USD + Bs. (tasa BCV en 3 capas), EE.UU. y Europa.
            </p>
            <LiveMultiCurrencyDemo />
          </div>

          <div className="flex flex-col justify-between rounded-[2rem] bg-[#F5F5F7] p-7 lg:col-span-5">
            <div>
              <h3 className="font-apple-display mb-2 text-2xl font-bold">
                Tu socio felino en cada venta
              </h3>
              <p className="font-apple-body mb-4 text-sm text-[#6E6E73]">
                Un toque humano que hace tu plataforma memorable desde el primer segundo.
              </p>
            </div>
            <img
              src="/brand/tuna-cat-hero.jpg"
              alt="Mascota de TUNA"
              className="aspect-square w-full rounded-2xl object-cover shadow-sm"
            />
          </div>

          <div className="rounded-[2rem] bg-[#F5F5F7] p-7 lg:col-span-6">
            <h3 className="font-apple-display mb-2 text-2xl font-bold">
              Edita el ticket después de hablar por WhatsApp
            </h3>
            <p className="font-apple-body mb-5 text-sm text-[#6E6E73]">
              El inventario solo se descuenta cuando tú confirmas el pedido real.
            </p>
            <LiveInboxEditDemo />
          </div>

          <div className="rounded-[2rem] bg-[#F5F5F7] p-7 lg:col-span-6">
            <h3 className="font-apple-display mb-2 text-2xl font-bold">
              Listo para tu rubro o desde cero
            </h3>
            <p className="font-apple-body mb-5 text-sm text-[#6E6E73]">
              Abastos, repostería, moda o un lienzo completamente libre.
            </p>
            <LiveRubroTabs />
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium text-neutral-600">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4 text-teal-700" /> Importación CSV/JSON en 3 pasos
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4 text-teal-700" /> Reportes semanales y mensuales
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Footer CTA */}
      <section className="border-t border-neutral-200 bg-[#F5F5F7] py-20 text-center">
        <div className="mx-auto max-w-2xl px-6">
          <h2 className="font-apple-display text-4xl font-bold sm:text-5xl">
            Empieza hoy con 33 días gratis.
          </h2>
          <p className="font-apple-body mt-4 text-base text-[#6E6E73]">
            Inicia con Google y publica tu catálogo en menos de 2 minutos.
          </p>
          <Link
            href="/crear-tienda"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#1D1D1F] px-8 py-4 text-base font-semibold text-white transition hover:bg-neutral-800"
          >
            Crear mi tienda ahora
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
