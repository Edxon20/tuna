import Link from "next/link";
import { ArrowRight, CheckCircle2, Globe2, MessageCircle, ShieldCheck, Sparkles, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function TunaLandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/60 via-white to-slate-50">
      <header className="sticky top-0 z-30 border-b bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Store className="h-5 w-5" />
            </span>
            <span className="text-xl tracking-tight">TUNA</span>
            <span className="hidden rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-800 sm:inline-block">
              SaaS Commerce
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Iniciar sesión
              </Button>
            </Link>
            <Link href="/crear-tienda">
              <Button size="sm" className="bg-teal-700 hover:bg-teal-800">
                Crear mi tienda
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
              <Sparkles className="h-3.5 w-3.5" />
              Diseñado para negocios en LATAM, Estados Unidos y Europa
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Tu tienda online lista en minutos, conectada directo a tu WhatsApp
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              Crea tu catálogo multi-moneda en minutos, recibe pedidos en tu Buzón sin dañar tu
              inventario, edita cantidades al instante y genera comprobantes profesionales para tus
              clientes.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/crear-tienda">
                <Button size="lg" className="w-full bg-teal-700 px-7 text-base hover:bg-teal-800 sm:w-auto">
                  Crear mi tienda gratis (33 días)
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Ya tengo tienda · Entrar
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Globe2 className="mb-2 h-8 w-8 text-teal-700" />
                <CardTitle>Multi-País y Multi-Moneda</CardTitle>
                <CardDescription>
                  Soporte para LATAM, Estados Unidos y Europa en su moneda local, más modo dual
                  USD + Bs. con tasa BCV automática u override manual para Venezuela.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <MessageCircle className="mb-2 h-8 w-8 text-teal-700" />
                <CardTitle>Buzón + WhatsApp sin fricción</CardTitle>
                <CardDescription>
                  El cliente arma su carrito, genera su ticket y abre WhatsApp con su código único.
                  Tú editas cantidades (ej. 5 → 3) antes de descontar stock real.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <ShieldCheck className="mb-2 h-8 w-8 text-teal-700" />
                <CardTitle>CRM, Comprobante PDF y Reportes</CardTitle>
                <CardDescription>
                  Agenda clientes con Cédula/RIF o RFC/CURP, emite Nota de Entrega PDF y exporta
                  reportes semanales/mensuales en CSV, Excel y PDF.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        <section className="border-t bg-white py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold text-slate-900">Empieza con plantilla o desde cero</h2>
              <p className="mt-2 text-sm text-slate-600">
                Elige tu rubro al registrarte y edita o borra cualquier categoría sin restricciones.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "Tienda General",
                  desc: "Despensa, snacks, bebidas y abastos diarios.",
                },
                {
                  title: "Repostería y Tortas",
                  desc: "Porciones, sabores y pedidos por encargo.",
                },
                {
                  title: "Ropa y Moda",
                  desc: "Variantes por talla, color y colección.",
                },
                {
                  title: "Desde Cero",
                  desc: "Lienzo completamente libre para tu negocio.",
                },
              ].map((item) => (
                <Card key={item.title} className="border-slate-200">
                  <CardContent className="pt-6">
                    <div className="mb-2 flex items-center gap-2 font-semibold text-slate-900">
                      <CheckCircle2 className="h-4 w-4 text-teal-700" />
                      {item.title}
                    </div>
                    <p className="text-sm text-slate-600">{item.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-slate-50 py-8 text-center text-sm text-slate-500">
        TUNA Commerce Platform · Arquitectura Multi-Tenant Next.js + PostgreSQL
      </footer>
    </div>
  );
}
