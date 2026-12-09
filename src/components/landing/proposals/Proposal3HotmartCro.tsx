"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Flame, Store, XCircle } from "lucide-react";
import {
  LiveInboxEditDemo,
  LiveMultiCurrencyDemo,
  LivePhoneMockup,
} from "@/components/landing/interactive-widgets";

export function Proposal3HotmartCro() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      {/* Top Conversion Strip */}
      <div className="bg-neutral-950 px-4 py-2.5 text-center text-xs font-semibold text-white">
        <span className="text-amber-400">NUEVO:</span> Activa tu tienda hoy con{" "}
        <strong>33 días 100% gratis</strong> y <strong>0% comisión por venta</strong> · LATAM,
        EE.UU. y Europa
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2 font-extrabold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5A36] text-white">
              <Store className="h-5 w-5" />
            </span>
            <span className="font-apple-display text-xl">TUNA</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-semibold text-neutral-600 hover:text-black">
              Ingresar
            </Link>
            <Link
              href="/crear-tienda"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A36] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e84a27]"
            >
              Quiero mis 33 días gratis
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Aggressive Benefit Hero */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 md:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3.5 py-1 text-xs font-bold text-[#FF5A36]">
              <Flame className="h-3.5 w-3.5" />
              Para tiendas locales que venden todos los días por WhatsApp
            </div>
            <h1 className="font-apple-display text-4xl font-extrabold text-neutral-950 sm:text-6xl">
              Vende 3x más rápido por WhatsApp sin perder un solo pedido.
            </h1>
            <p className="font-apple-body mt-5 text-lg text-neutral-600">
              Deja de enviar fotos pesadas y listas de precios manuales. Con TUNA tu cliente arma su
              pedido en segundos, tú lo ajustas en tu Buzón antes de descontar inventario y cierras
              la venta con comprobante PDF profesional.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm font-semibold text-neutral-800">
              {[
                "Precios en tu moneda local o USD + Bs. automáticos a tasa BCV",
                "Edita cantidades en el Buzón (ej. 5 → 3) sin arruinar tu stock",
                "Agenda de clientes (Cédula/RIF/RFC) + Reportes Excel y PDF listos",
              ].map((line) => (
                <li key={line} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/crear-tienda"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-8 py-4 text-base font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-[#e84a27]"
              >
                Crear mi tienda gratis ahora
                <ArrowRight className="h-5 w-5" />
              </Link>
              <span className="text-xs text-neutral-500">
                Sin tarjeta · Entra con Google en 1 clic
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LivePhoneMockup />
          </div>
        </div>
      </section>

      {/* Pain vs Transformation (Hotmart Signature) */}
      <section className="border-y bg-neutral-50 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-apple-display text-center text-3xl font-extrabold sm:text-4xl">
            ¿Cuánto dinero pierdes hoy por desorden en tus chats?
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-red-200 bg-white p-7">
              <div className="mb-4 text-sm font-extrabold uppercase tracking-wider text-red-600">
                Antes · Vendiendo a mano
              </div>
              <ul className="space-y-3 text-sm text-neutral-700">
                {[
                  'Respondiendo "¿precio?" y reenviando fotos 50 veces al día',
                  "Calculando a mano el dólar del día en cada mensaje",
                  "Clientes que cambian el pedido y te descuadran el inventario",
                  "Sin saber cuánto vendiste esta semana ni quién compra más",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50/40 p-7">
              <div className="mb-4 text-sm font-extrabold uppercase tracking-wider text-emerald-700">
                Con TUNA · Ventas en piloto automático
              </div>
              <ul className="space-y-3 text-sm font-medium text-neutral-900">
                {[
                  "Un solo link con tu catálogo rápido, fotos WebP y precios actualizados",
                  "Conversión automática USD + Bs. (BCV) o tu moneda local al instante",
                  "Buzón editable: ajustas 5 → 3 y recién al confirmar se descuenta stock",
                  "Comprobante PDF + Agenda CRM + Reportes semanales/mensuales en 1 clic",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Proof */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-8 lg:grid-cols-2">
          <LiveMultiCurrencyDemo />
          <LiveInboxEditDemo />
        </div>
      </section>

      {/* Final High-Conversion CTA with Mascot */}
      <section className="bg-neutral-950 py-16 text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 px-5 md:flex-row">
          <img
            src="/brand/tuna-cat-hero.jpg"
            alt="Mascota Gato de TUNA"
            className="h-44 w-44 shrink-0 rounded-3xl border-2 border-white/15 object-cover"
          />
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Garantía total · 33 días gratis
            </div>
            <h2 className="font-apple-display mt-2 text-3xl font-extrabold sm:text-4xl">
              Empieza hoy mismo y publica tu tienda en menos de 2 minutos.
            </h2>
            <p className="font-apple-body mt-3 text-sm text-neutral-300">
              Tus ventas no pagan comisión. Tus clientes quedan guardados en tu propia agenda.
            </p>
            <Link
              href="/crear-tienda"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-7 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#e84a27]"
            >
              Activar mis 33 días gratis
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
