import React from "react";
import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, Circle, Inbox, MessageCircle, Package, Sparkles, TrendingUp, Users } from "lucide-react";
import { Prisma } from "@prisma/client";
import { requireTenantAccess } from "@/lib/auth/guards";
import { resolveEffectiveRateForTenant } from "@/lib/currency/bcv";
import { formatCurrency } from "@/lib/currency/format";
import { prisma } from "@/lib/db/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function TenantDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await requireTenantAccess(slug, {
    allowedRoles: ["OWNER", "ADMIN", "STAFF"],
    allowSuspendedRead: true,
  });

  const [pendingOrders, confirmedOrders, productsCount, categoriesCount, customersCount, theme, exchangeRate] =
    await Promise.all([
      prisma.order.count({
        where: { tenantId: ctx.tenant.id, status: "PENDING_CONFIRMATION" },
      }),
      prisma.order.findMany({
        where: { tenantId: ctx.tenant.id, status: "CONFIRMED" },
        include: {
          items: true,
          customer: {
            select: { id: true, name: true, idType: true, idNumber: true, phone: true },
          },
        },
      }),
      prisma.product.count({ where: { tenantId: ctx.tenant.id, isActive: true } }),
      prisma.category.count({ where: { tenantId: ctx.tenant.id, isActive: true } }),
      prisma.customer.count({ where: { tenantId: ctx.tenant.id } }),
      prisma.storeTheme.findUnique({
        where: { tenantId: ctx.tenant.id },
        select: { logoUrl: true, heroTitle: true },
      }),
      resolveEffectiveRateForTenant(ctx.tenant),
    ]);

  let totalRevenueDecimal = new Prisma.Decimal(0);
  const productAgg = new Map<
    string,
    { sku: string; name: string; variant: string; units: number; revenue: Prisma.Decimal }
  >();
  const customerAgg = new Map<
    string,
    {
      id: string;
      name: string;
      idLabel: string;
      phone: string | null;
      ordersCount: number;
      spent: Prisma.Decimal;
    }
  >();

  for (const ord of confirmedOrders) {
    totalRevenueDecimal = totalRevenueDecimal.add(ord.totalAmount);

    for (const item of ord.items) {
      if (item.confirmedQty <= 0) continue;
      const key = `${item.skuSnapshot}::${item.productNameSnapshot}::${item.variantNameSnapshot}`;
      const prev = productAgg.get(key) ?? {
        sku: item.skuSnapshot,
        name: item.productNameSnapshot,
        variant: item.variantNameSnapshot,
        units: 0,
        revenue: new Prisma.Decimal(0),
      };
      prev.units += item.confirmedQty;
      prev.revenue = prev.revenue.add(item.lineTotal);
      productAgg.set(key, prev);
    }

    if (ord.customer) {
      const prevCust = customerAgg.get(ord.customer.id) ?? {
        id: ord.customer.id,
        name: ord.customer.name,
        idLabel: ord.customer.idNumber
          ? `${ord.customer.idType ?? "ID"} ${ord.customer.idNumber}`
          : "Sin ID",
        phone: ord.customer.phone,
        ordersCount: 0,
        spent: new Prisma.Decimal(0),
      };
      prevCust.ordersCount += 1;
      prevCust.spent = prevCust.spent.add(ord.totalAmount);
      customerAgg.set(ord.customer.id, prevCust);
    }
  }

  const top10Products = Array.from(productAgg.values())
    .sort((a, b) => b.units - a.units || b.revenue.comparedTo(a.revenue))
    .slice(0, 10);

  const top3Customers = Array.from(customerAgg.values())
    .sort((a, b) => b.spent.comparedTo(a.spent) || b.ordersCount - a.ordersCount)
    .slice(0, 3);

  const totalRevenue = totalRevenueDecimal.toFixed(2);
  const usedMiB = (Number(ctx.tenant.storageUsedBytes) / (1024 * 1024)).toFixed(2);
  const quotaMiB = (Number(ctx.tenant.storageQuotaBytes) / (1024 * 1024)).toFixed(0);

  const setupSteps = [
    {
      id: "logo",
      done: Boolean(theme?.logoUrl),
      title: "Sube el logo de tu tienda",
      desc: "Aparecerá en la cabecera de tu tienda y en tus recibos.",
      href: `/admin/${slug}/apariencia#logo`,
      cta: "Subir logo",
    },
    {
      id: "theme",
      done: Boolean(theme?.heroTitle),
      title: "Personaliza diseño, colores y redes",
      desc: "Elige entre los 3 diseños, tu paleta y activa tus redes.",
      href: `/admin/${slug}/apariencia`,
      cta: "Ir a Apariencia",
    },
    {
      id: "categories",
      done: categoriesCount > 0,
      title: "Crea tus categorías",
      desc: "Organiza tus productos y agrégales una foto.",
      href: `/admin/${slug}/categorias`,
      cta: "Crear categorías",
    },
    {
      id: "products",
      done: productsCount > 0,
      title: "Agrega tus primeros productos",
      desc: "Publica tu catálogo o importa desde Excel / CSV.",
      href: `/admin/${slug}/productos`,
      cta: "Agregar productos",
    },
  ];
  const completedSetupCount = setupSteps.filter((s) => s.done).length;
  const showInitialSetup = completedSetupCount < setupSteps.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panel de {ctx.tenant.name}</h1>
          <p className="text-sm text-slate-600">
            País: {ctx.tenant.country} · Moneda: {ctx.tenant.currency}
            {ctx.tenant.secondaryCurrency ? ` + ${ctx.tenant.secondaryCurrency}` : ""}
          </p>
        </div>
        <Link href={`/admin/${slug}/buzon`}>
          <Button className="bg-teal-700 text-white hover:bg-teal-800">
            Abrir Buzón de Pedidos
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>

      {showInitialSetup && (
        <Card className="border-teal-600/40 bg-teal-50/40 dark:border-teal-700/50 dark:bg-teal-950/20">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-5 w-5 text-teal-700" />
                  Configuración inicial de tu tienda
                </CardTitle>
                <CardDescription>
                  Completa estos pasos para dejar tu tienda lista para recibir pedidos.
                </CardDescription>
              </div>
              <span className="rounded-full bg-teal-700 px-3 py-1 text-xs font-bold text-white">
                {completedSetupCount} de {setupSteps.length} listos
              </span>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {setupSteps.map((step) => (
              <div
                key={step.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-2.5">
                  {step.done ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        step.done ? "text-slate-500 line-through" : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="text-xs text-slate-500">{step.desc}</p>
                  </div>
                </div>
                {!step.done && (
                  <Link href={step.href} className="shrink-0">
                    <Button size="sm" variant="outline" className="text-xs">
                      {step.cta}
                    </Button>
                  </Link>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Inbox className="h-4 w-4 text-amber-600" />
              Por confirmar en Buzón
            </CardDescription>
            <CardTitle className="text-3xl">{pendingOrders}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            No descuentan stock hasta confirmar.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              Ventas confirmadas ({confirmedOrders.length})
            </CardDescription>
            <CardTitle className="text-3xl">
              {formatCurrency(totalRevenue, ctx.tenant.currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Calculado sobre cantidades confirmadas.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Package className="h-4 w-4 text-teal-700" />
              Productos activos
            </CardDescription>
            <CardTitle className="text-3xl">{productsCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Cuota de medios: {usedMiB} / {quotaMiB} MiB
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-sky-600" />
              Clientes agendados
            </CardDescription>
            <CardTitle className="text-3xl">{customersCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            {ctx.tenant.country === "VE" && exchangeRate
              ? `${exchangeRate.isManualOverride ? "Tasa manual" : "Tasa BCV"}: Bs. ${Number(exchangeRate.rate).toFixed(2)}`
              : "Agenda CRM lista para comprobantes."}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Top 10 Productos Más Vendidos</CardTitle>
            <CardDescription>
              Basado en ventas confirmadas reales de tu tienda.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y p-0">
            {top10Products.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Aún no hay ventas confirmadas. Confirma tu primer pedido en el Buzón.
              </div>
            ) : (
              top10Products.map((p, idx) => (
                <div
                  key={`${p.sku}-${idx}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900">{p.name}</div>
                      <div className="truncate text-xs text-slate-500">
                        {p.variant} · SKU: {p.sku}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-bold text-slate-900">
                      {formatCurrency(p.revenue.toFixed(2), ctx.tenant.currency)}
                    </div>
                    <div className="text-xs text-slate-500">{p.units} uds.</div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-4 w-4 text-amber-500" />
              Top 3 Mejores Clientes
            </CardTitle>
            <CardDescription>Clientes con mayor volumen de compra confirmado.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y p-0">
            {top3Customers.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Aún no hay clientes con compras confirmadas.
              </div>
            ) : (
              top3Customers.map((c, idx) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-extrabold text-amber-800">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900">{c.name}</div>
                      <div className="truncate text-xs text-slate-500">
                        {c.idLabel} · {c.ordersCount} pedido(s)
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right font-bold text-slate-900">
                      {formatCurrency(c.spent.toFixed(2), ctx.tenant.currency)}
                    </div>
                    {c.phone && (
                      <a
                        href={`https://wa.me/${c.phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Escribir por WhatsApp"
                        className="rounded-lg border p-1.5 text-emerald-600 hover:bg-emerald-50"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
