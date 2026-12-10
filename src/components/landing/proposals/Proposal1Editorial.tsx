"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Box, Check, MessageCircle, ShieldCheck, Store } from "lucide-react";
import {
  LiveInboxEditDemo,
  LiveMultiCurrencyDemo,
  LivePhoneMockup,
  LiveRubroTabs,
} from "@/components/landing/interactive-widgets";

export function Proposal1Editorial() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from("[data-gsap-hero]", {
        opacity: 0,
        y: 22,
        duration: 0.7,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      gsap.utils.toArray<HTMLElement>("[data-gsap-reveal]").forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 28,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-[#FAF8F5] text-[#111111] dark:bg-[#0B0C0E] dark:text-neutral-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-black/10 bg-[#FAF8F5]/90 backdrop-blur-md dark:border-white/10 dark:bg-[#0B0C0E]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111111] text-white dark:bg-teal-500 dark:text-black">
              <Store className="h-4 w-4" />
            </span>
            <span className="font-apple-display text-xl font-extrabold text-[#111111] dark:text-white">
              TUNA
            </span>
            <span className="hidden rounded-full border border-black/15 bg-[#FACC15] px-2.5 py-0.5 text-[11px] font-bold text-[#111111] sm:inline-block">
              20 días gratis
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/tienda-3d"
              className="hidden items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-400/15 px-3.5 py-1.5 text-xs font-extrabold text-amber-900 transition hover:bg-amber-400/30 sm:inline-flex dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300"
            >
              <Box className="h-3.5 w-3.5" />
              Demo Tienda 3D
            </Link>
            <Link
              href="/login"
              className="text-sm font-semibold text-neutral-700 transition hover:text-black dark:text-neutral-300 dark:hover:text-white"
            >
              Entrar
            </Link>
            <Link
              href="/crear-tienda"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 dark:bg-white dark:text-black dark:hover:bg-teal-400"
            >
              Crear mi tienda
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-14 md:pt-20">
        <div data-gsap-reveal className="grid items-center gap-12 lg:grid-cols-12">
          <div data-gsap-hero className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 shadow-xs dark:border-white/15 dark:bg-white/10 dark:text-neutral-200">
              <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
              LATAM · Estados Unidos · Europa · 0% comisión por venta
            </div>
            <h1 className="font-apple-display text-4xl font-extrabold text-[#111111] dark:text-white sm:text-6xl">
              Deja de responder &ldquo;¿precio?&rdquo; todo el día.
              <span className="mt-2 block text-teal-700 dark:text-teal-400">
                Convierte tu WhatsApp en una máquina de ventas.
              </span>
            </h1>
            <p className="font-apple-body mt-6 max-w-xl text-lg text-[#3F3F46] dark:text-neutral-300">
              Tus clientes eligen en tu catálogo, arman su carrito y te envían el pedido listo a tu
              WhatsApp. Tú editas cantidades al vuelo sin dañar tu inventario, muestras precios en
              tu moneda (o USD + Bs. a tasa BCV) y entregas comprobante PDF en 1 clic.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/crear-tienda"
                className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-7 py-4 text-base font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-teal-700 dark:bg-teal-500 dark:text-black dark:hover:bg-teal-400"
              >
                Crear mi tienda gratis (20 días)
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-black/20 bg-white px-6 py-4 text-sm font-bold text-[#111111] transition hover:bg-neutral-100 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              >
                Ya tengo cuenta
              </Link>
              <Link
                href="/tienda-3d"
                className="inline-flex items-center gap-2 rounded-full border-2 border-amber-500 bg-amber-400/20 px-5 py-4 text-sm font-extrabold text-[#111111] transition hover:bg-amber-400/35 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-200"
              >
                <Box className="h-4 w-4" />
                Ver Demo Tienda 3D (360°)
              </Link>
            </div>
            <p className="mt-3 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Entra con Google en 10 segundos · Sin tarjeta de crédito · Cancela cuando quieras
            </p>
          </div>

          <div className="relative lg:col-span-5">
            <div className="relative mx-auto max-w-md">
              <div className="overflow-hidden rounded-3xl border-2 border-[#111111] bg-[#FAF8F5] p-3 shadow-[8px_8px_0px_#111111] dark:border-white/20 dark:bg-[#16181D] dark:shadow-[8px_8px_0px_#14B8A6]">
                <img
                  src="/brand/tuna-cat-hero.jpg"
                  alt="Mascota Gato de TUNA sosteniendo ticket #0428"
                  className="aspect-square w-full rounded-2xl object-cover"
                />
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#111111] px-4 py-3 text-white dark:bg-black">
                  <div>
                    <div className="text-xs font-bold text-[#FACC15]">
                      &ldquo;Tú solo cobra. Yo ordeno tus pedidos.&rdquo;
                    </div>
                    <div className="text-[11px] text-neutral-300">
                      — Tuno, el gato oficial de TUNA
                    </div>
                  </div>
                  <MessageCircle className="h-5 w-5 text-teal-400" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Product Stage */}
      <section className="border-y border-black/10 bg-white py-20 dark:border-white/10 dark:bg-[#111317]">
        <div className="mx-auto max-w-6xl px-5">
          <div data-gsap-reveal className="mb-12 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400">
              Hecho para el comercio real
            </span>
            <h2 className="font-apple-display mt-2 text-3xl font-extrabold text-[#111111] dark:text-white sm:text-5xl">
              Pruébalo aquí mismo antes de registrarte.
            </h2>
          </div>

          <div data-gsap-reveal className="grid items-start gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <LiveMultiCurrencyDemo />
              <LiveInboxEditDemo />
            </div>
            <div className="space-y-6 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-black/10 bg-[#FAF8F5] p-4 dark:border-white/10 dark:bg-[#181A20]">
                <img
                  src="/brand/tuna-cat-inbox.jpg"
                  alt="Gato de TUNA ajustando pedido de 5 a 3"
                  className="aspect-square w-full rounded-xl object-cover"
                />
                <p className="mt-3 text-sm font-semibold text-neutral-800 dark:text-white">
                  ¿Te pidieron 5 y luego te dijeron &ldquo;mejor dame 3&rdquo; por WhatsApp?
                </p>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
                  Editas el ticket en tu Buzón antes de confirmar. Tu inventario real nunca se
                  daña.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rubros + Phone Preview */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div data-gsap-reveal className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-apple-display text-3xl font-extrabold text-[#111111] dark:text-white sm:text-4xl">
              Plantillas por rubro o lienzo en blanco. Sin jaulas.
            </h2>
            <p className="font-apple-body mt-4 mb-6 text-base text-[#3F3F46] dark:text-neutral-300">
              Elige tu industria al empezar y TUNA te sugiere categorías y variantes listas. ¿No te
              sirven? Borra todo o empieza desde cero.
            </p>
            <LiveRubroTabs />
          </div>
          <div className="lg:col-span-6">
            <LivePhoneMockup />
          </div>
        </div>
      </section>

      {/* Gumroad-style Offer Band */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="rounded-3xl border-2 border-[#111111] bg-[#FACC15] p-8 shadow-[8px_8px_0px_#111111] dark:border-white/20 dark:shadow-[8px_8px_0px_#14B8A6] sm:p-12">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-3 py-1 text-xs font-bold text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-[#FACC15]" />
                0% COMISIÓN POR VENTA · TUS CLIENTES SON TUYOS
              </div>
              <h2 className="font-apple-display text-3xl font-extrabold text-[#111111] sm:text-5xl">
                Lanza tu tienda hoy. Pruébala 20 días gratis.
              </h2>
              <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-[#111111]">
                <span className="inline-flex items-center gap-1">
                  <Check className="h-4 w-4" /> Imágenes WebP automáticas
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="h-4 w-4" /> Comprobantes PDF + CRM
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="h-4 w-4" /> Reportes CSV y Excel
                </span>
              </div>
            </div>
            <Link
              href="/crear-tienda"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#111111] px-8 py-4 text-base font-bold text-white transition hover:scale-105"
            >
              Empezar ahora
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
