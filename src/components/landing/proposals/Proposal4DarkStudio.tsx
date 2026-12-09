"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles, Store } from "lucide-react";
import {
  LiveInboxEditDemo,
  LiveMultiCurrencyDemo,
  LivePhoneMockup,
  LiveRubroTabs,
} from "@/components/landing/interactive-widgets";

export function Proposal4DarkStudio() {
  return (
    <div className="min-h-screen bg-[#09090B] text-white">
      {/* Sleek Obsidian Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#09090B]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-black">
              <Store className="h-4 w-4" />
            </span>
            <span className="font-apple-display text-lg font-bold tracking-tight">TUNA</span>
            <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 sm:inline-block">
              Pro Commerce
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium text-neutral-400 hover:text-white">
              Entrar
            </Link>
            <Link
              href="/crear-tienda"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-sm font-bold text-black transition hover:bg-emerald-400"
            >
              Crear tienda
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Cinematic Dark Hero */}
      <section className="relative overflow-hidden px-6 pb-20 pt-16 md:pt-24">
        <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-[640px] -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="relative mx-auto max-w-5xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-neutral-200">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            LATAM · Estados Unidos · Europa · 33 días gratis
          </div>
          <h1 className="font-apple-display text-5xl font-bold text-white sm:text-7xl">
            El sistema operativo para
            <span className="block bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">
              vender por WhatsApp.
            </span>
          </h1>
          <p className="font-apple-body mx-auto mt-6 max-w-2xl text-lg text-neutral-400">
            Catálogo veloz con imágenes WebP, multi-moneda (MXN, USD, EUR y Bs. a tasa BCV), buzón
            de pedidos editable sin dañar stock y comprobantes PDF en un solo lugar.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/crear-tienda"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-8 py-4 text-base font-bold text-black shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-300"
            >
              Lanzar mi tienda gratis (33 días)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Iniciar sesión
            </Link>
          </div>
        </div>
      </section>

      {/* Dark Bento Showcase */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-7 lg:col-span-5">
            <LivePhoneMockup dark />
          </div>

          <div className="flex flex-col justify-between gap-6 lg:col-span-7">
            <LiveMultiCurrencyDemo dark />
            <LiveInboxEditDemo dark />
          </div>
        </div>
      </section>

      {/* Collector Mascot + Rubros */}
      <section className="border-t border-white/10 bg-[#0D0D10] py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-apple-display text-3xl font-bold sm:text-4xl">
              Personalidad propia. Velocidad industrial.
            </h2>
            <p className="font-apple-body mt-3 mb-6 text-base text-neutral-400">
              Empieza con plantillas diseñadas para abastos, repostería o moda — o crea tu tienda
              totalmente desde cero.
            </p>
            <LiveRubroTabs dark />
          </div>
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#141418] p-4">
              <img
                src="/brand/tuna-cat-hero.jpg"
                alt="Gato de TUNA"
                className="aspect-square w-full rounded-2xl object-cover"
              />
              <div className="mt-3 flex items-center justify-between text-xs text-neutral-300">
                <span className="font-semibold text-white">Tuno · Mascota TUNA</span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <ShieldCheck className="h-4 w-4" /> 0% comisiones
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
