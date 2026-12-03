import React from "react";
import Link from "next/link";
import { ArrowRight, Inbox, Package, TrendingUp, Users } from "lucide-react";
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

  const [pendingOrders, confirmedAgg, productsCount, customersCount, exchangeRate] =
    await Promise.all([
      prisma.order.count({
        where: { tenantId: ctx.tenant.id, status: "PENDING_CONFIRMATION" },
      }),
      prisma.order.aggregate({
        where: { tenantId: ctx.tenant.id, status: "CONFIRMED" },
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      prisma.product.count({ where: { tenantId: ctx.tenant.id, isActive: true } }),
      prisma.customer.count({ where: { tenantId: ctx.tenant.id } }),
      resolveEffectiveRateForTenant(ctx.tenant),
    ]);

  const totalRevenue = confirmedAgg._sum.totalAmount?.toString() ?? "0";
  const usedMiB = (Number(ctx.tenant.storageUsedBytes) / (1024 * 1024)).toFixed(2);
  const quotaMiB = (Number(ctx.tenant.storageQuotaBytes) / (1024 * 1024)).toFixed(0);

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
          <Button className="bg-teal-700 hover:bg-teal-800">
            Abrir Buzón de Pedidos
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>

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
              Ventas confirmadas ({confirmedAgg._count._all})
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
              ? `Tasa BCV/Activa: Bs. ${Number(exchangeRate.rate).toFixed(2)}`
              : "Agenda CRM lista para comprobantes."}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
