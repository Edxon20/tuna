"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Store, Zap } from "lucide-react";
import {
  LiveInboxEditDemo,
  LiveMultiCurrencyDemo,
  LiveRubroTabs,
} from "@/components/landing/interactive-widgets";

export function Proposal6PopGumroad() {
  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#111111]">
      {/* Bold Gumroad-style Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#111111] bg-[#FFFDF7]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#FDE047] text-[#111111] shadow-[2px_2px_0px_#111111]">
              <Store className="h-5 w-5" />
            </span>
            <span className="font-apple-display text-2xl font-black">TUNA</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border-2 border-[#111111] bg-white px-4 py-2 text-sm font-bold transition hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_#111111]"
            >
              Entrar
            </Link>
            <Link
              href="/crear-tienda"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#111111] px-5 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-teal-600 hover:shadow-[3px_3px_0px_#111111]"
            >
              Crear tienda
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Split Color-Blocked Hero */}
      <section className="border-b-2 border-[#111111]">
        <div className="mx-auto grid max-w-6xl lg:grid-cols-12">
          <div className="border-b-2 border-[#111111] bg-[#FFFDF7] px-6 py-14 lg:col-span-7 lg:border-b-0 lg:border-r-2 lg:py-20">
            <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#CCFBF1] px-3.5 py-1 text-xs font-extrabold">
              <Zap className="h-3.5 w-3.5" />
              33 DÍAS GRATIS · LATAM · EE.UU. · EUROPA
            </div>
            <h1 className="font-apple-display text-4xl font-black leading-[1.02] sm:text-6xl">
              Vender online no debería costarte un riñón ni 3 semanas.
            </h1>
            <p className="font-apple-body mt-5 max-w-xl text-lg text-neutral-700">
              Crea tu tienda con un clic en Google, cobra en tu moneda (o en USD + Bs. a tasa BCV
              sin mover un dedo) y recibe pedidos ordenados directo en tu WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/crear-tienda"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#111111] bg-[#FDE047] px-7 py-4 text-base font-black text-[#111111] shadow-[5px_5px_0px_#111111] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111]"
              >
                Lanzar mi tienda gratis
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border-2 border-[#111111] bg-white px-6 py-4 text-sm font-extrabold shadow-[5px_5px_0px_#111111] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111]"
              >
                Ya tengo tienda
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center bg-[#CCFBF1] p-8 lg:col-span-5">
            <div className="w-full max-w-sm overflow-hidden rounded-3xl border-2 border-[#111111] bg-white p-3 shadow-[6px_6px_0px_#111111]">
              <img
                src="/brand/tuna-cat-hero.jpg"
                alt="Gato oficial de TUNA"
                className="aspect-square w-full rounded-2xl border-2 border-[#111111] object-cover"
              />
              <div className="mt-3 rounded-xl border-2 border-[#111111] bg-[#FDE047] px-4 py-2.5 text-center text-xs font-black">
                SIN COMISIONES · SIN COMPLICACIONES · 100% TUYO
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bold Interactive Cards */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-10 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-teal-700" />
          <h2 className="font-apple-display text-3xl font-black sm:text-4xl">
            Juega con las herramientas reales de TUNA
          </h2>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border-2 border-[#111111] bg-[#FDE047]/35 p-4 shadow-[6px_6px_0px_#111111]">
            <LiveMultiCurrencyDemo />
          </div>
          <div className="rounded-3xl border-2 border-[#111111] bg-[#CCFBF1]/60 p-4 shadow-[6px_6px_0px_#111111]">
            <LiveInboxEditDemo />
          </div>
        </div>

        <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
          <div className="rounded-3xl border-2 border-[#111111] bg-white p-4 shadow-[6px_6px_0px_#111111] lg:col-span-7">
            <LiveRubroTabs />
          </div>
          <div className="overflow-hidden rounded-3xl border-2 border-[#111111] bg-[#FFEDD5] p-4 shadow-[6px_6px_0px_#111111] lg:col-span-5">
            <img
              src="/brand/tuna-cat-inbox.jpg"
              alt="Gato de TUNA editando ticket"
              className="aspect-square w-full rounded-2xl border-2 border-[#111111] object-cover"
            />
          </div>
        </div>
      </section>

      {/* Rebellious Footer CTA */}
      <section className="border-t-2 border-[#111111] bg-[#111111] py-16 text-center text-white">
        <div className="mx-auto max-w-2xl px-5">
          <h2 className="font-apple-display text-4xl font-black sm:text-5xl">
            ¿Listo para dejar de perder ventas por chat?
          </h2>
          <p className="font-apple-body mt-4 text-base text-neutral-300">
            Prueba TUNA 33 días gratis. Entra con Google y comparte tu catálogo hoy mismo.
          </p>
          <Link
            href="/crear-tienda"
            className="mt-7 inline-flex items-center gap-2 rounded-xl border-2 border-white bg-[#FDE047] px-8 py-4 text-base font-black text-[#111111] shadow-[4px_4px_0px_#FFFFFF] transition hover:translate-x-[2px] hover:translate-y-[2px]"
          >
            Crear mi tienda ahora
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
