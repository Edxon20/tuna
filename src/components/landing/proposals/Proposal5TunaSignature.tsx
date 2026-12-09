"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircle, ShieldCheck, Store } from "lucide-react";
import {
  LiveInboxEditDemo,
  LiveMultiCurrencyDemo,
  LivePhoneMockup,
  LiveRubroTabs,
} from "@/components/landing/interactive-widgets";

export function Proposal5TunaSignature() {
  return (
    <div className="min-h-screen bg-[#FCFBF8] text-[#111315]">
      {/* Hybrid Clean Header */}
      <header className="sticky top-0 z-30 border-b border-black/8 bg-[#FCFBF8]/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Store className="h-5 w-5" />
            </span>
            <span className="font-apple-display text-xl font-extrabold">TUNA</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-semibold text-neutral-600 hover:text-black">
              Iniciar sesión
            </Link>
            <Link
              href="/crear-tienda"
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-800"
            >
              Crear tienda gratis
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero: Shopify Authority + Hotmart Hook + Gumroad Mascot Badge */}
      <section className="mx-auto max-w-6xl px-5 pb-18 pt-12 md:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-teal-700/10 px-3 py-1 text-xs font-bold text-teal-800">
                LATAM · EE.UU. · Europa
              </span>
              <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-extrabold text-neutral-950">
                33 días gratis · 0% comisiones
              </span>
            </div>

            <h1 className="font-apple-display text-4xl font-extrabold text-[#111315] sm:text-6xl">
              Tu tienda online lista hoy.
              <span className="mt-1 block text-teal-700">
                Tus pedidos ordenados directo en WhatsApp.
              </span>
            </h1>

            <p className="font-apple-body mt-5 max-w-xl text-lg text-[#4B5563]">
              Deja atrás el desorden de enviar fotos y precios a mano. Publica tu catálogo
              multi-moneda (incluyendo USD + Bs. a tasa BCV), recibe tickets en tu Buzón editable y
              entrega comprobantes PDF a tus clientes.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/crear-tienda"
                className="inline-flex items-center gap-2 rounded-full bg-[#111315] px-8 py-4 text-base font-bold text-white shadow-lg transition hover:bg-teal-700"
              >
                Empezar mis 33 días gratis
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-6 py-4 text-sm font-bold text-[#111315] hover:bg-neutral-50"
              >
                Entrar con Google
              </Link>
            </div>

            {/* Mini mascot trust pill */}
            <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-2.5 pr-4 shadow-xs">
              <img
                src="/brand/tuna-cat-hero.jpg"
                alt="Gato de TUNA"
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div className="text-xs">
                <div className="font-bold text-neutral-900">
                  &ldquo;Si sabes usar WhatsApp, ya sabes usar TUNA.&rdquo;
                </div>
                <div className="text-neutral-500">
                  Hecho para abastos, reposterías, tiendas de ropa y emprendedores reales.
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LivePhoneMockup />
          </div>
        </div>
      </section>

      {/* 3-Step Horizontal Flow */}
      <section className="border-y border-black/8 bg-white py-14">
        <div className="mx-auto max-w-6xl px-5">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                n: "01",
                title: "El cliente arma su carrito",
                desc: "Navega tu catálogo veloz en WebP, ve precios en su moneda y pulsa pedir sin crear contraseñas.",
              },
              {
                n: "02",
                title: "Llega a tu Buzón y a WhatsApp",
                desc: "Recibe un código único (#0428). Si cambia de 5 a 3 unidades por chat, lo editas sin dañar tu stock.",
              },
              {
                n: "03",
                title: "Confirmas, cobras y emites PDF",
                desc: "Al confirmar se descuenta inventario real, agendas al cliente y descargas su Nota de Entrega PDF.",
              },
            ].map((step) => (
              <div key={step.n} className="rounded-2xl bg-[#FCFBF8] p-6 border border-black/6">
                <div className="font-apple-display text-3xl font-extrabold text-teal-700">
                  {step.n}
                </div>
                <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
                <p className="font-apple-body mt-1.5 text-sm text-neutral-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Playground */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-apple-display text-3xl font-extrabold sm:text-5xl">
              Diseñado para cómo vendes de verdad.
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
            <MessageCircle className="h-4 w-4" /> Interactúa con los demos en vivo
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <LiveMultiCurrencyDemo />
          <LiveInboxEditDemo />
        </div>

        <div className="mt-8">
          <LiveRubroTabs />
        </div>
      </section>

      {/* Dark Ink Closing Section with Mascot */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="overflow-hidden rounded-[2rem] bg-[#111315] p-8 text-white sm:p-12">
          <div className="grid items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-300">
                <ShieldCheck className="h-4 w-4" /> Sin riesgo · 33 días gratis
              </div>
              <h2 className="font-apple-display mt-3 text-3xl font-extrabold sm:text-5xl">
                Haz que tu negocio se vea de clase mundial desde hoy.
              </h2>
              <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-neutral-300">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Entra con Google
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Reportes CSV / Excel / PDF
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Importación masiva por SKU
                </span>
              </div>
              <Link
                href="/crear-tienda"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-amber-300 px-8 py-4 text-base font-extrabold text-black transition hover:bg-amber-200"
              >
                Crear mi tienda gratis
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
            <div className="md:col-span-4">
              <img
                src="/brand/tuna-cat-inbox.jpg"
                alt="Gato de TUNA cuidando tu inventario"
                className="aspect-square w-full rounded-2xl border border-white/15 object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
