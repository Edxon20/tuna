"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

interface ReportData {
  period: "weekly" | "monthly";
  range: { start: string; end: string; timezone: string };
  currency: string;
  kpis: {
    confirmedOrdersCount: number;
    totalRevenue: string;
    averageTicket: string;
    totalUnitsSold: number;
  };
  topProducts: Array<{
    sku: string;
    productName: string;
    variantName: string;
    unitsSold: number;
    revenue: string;
  }>;
}

export default function AdminReportsPage() {
  const { slug } = useParams<{ slug: string }>();
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/${slug}/reports?period=${period}`);
      const data = await res.json();
      if (res.ok) setReport(data);
    } finally {
      setLoading(false);
    }
  }, [slug, period]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reportes de Ventas</h1>
          <p className="text-sm text-slate-600">
            Calculado sobre pedidos confirmados y cantidades reales despachadas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={period === "weekly" ? "default" : "outline"}
            className={period === "weekly" ? "bg-teal-700 hover:bg-teal-800" : ""}
            onClick={() => setPeriod("weekly")}
          >
            Semanal
          </Button>
          <Button
            size="sm"
            variant={period === "monthly" ? "default" : "outline"}
            className={period === "monthly" ? "bg-teal-700 hover:bg-teal-800" : ""}
            onClick={() => setPeriod("monthly")}
          >
            Mensual
          </Button>
          <a href={`/api/admin/${slug}/reports/export?period=${period}&format=csv`}>
            <Button size="sm" variant="outline">
              <Download className="mr-1.5 h-4 w-4" />
              CSV
            </Button>
          </a>
          <a href={`/api/admin/${slug}/reports/export?period=${period}&format=xlsx`}>
            <Button size="sm" variant="outline">
              <Download className="mr-1.5 h-4 w-4" />
              Excel
            </Button>
          </a>
          <a href={`/api/admin/${slug}/reports/export?period=${period}&format=pdf`}>
            <Button size="sm" variant="outline">
              <Download className="mr-1.5 h-4 w-4" />
              PDF
            </Button>
          </a>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3 rounded-xl border border-teal-600/20 bg-teal-50/50 px-4 py-2.5 dark:border-teal-800/50 dark:bg-teal-950/20">
            <TunoAnimated mode="loading" size="sm" />
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Tuno está calculando tus reportes...
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="space-y-2 pb-4">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-7 w-24" />
                </CardHeader>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-44" />
            </CardHeader>
            <CardContent className="divide-y p-0">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <div className="space-y-2 text-right">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : report && (
        <>
          <div className="text-xs text-slate-500">
            Rango: {report.range.start} al {report.range.end} ({report.range.timezone})
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Ingresos totales</CardDescription>
                <CardTitle className="text-2xl">
                  {report.kpis.totalRevenue} {report.currency}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Pedidos confirmados</CardDescription>
                <CardTitle className="text-2xl">{report.kpis.confirmedOrdersCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Ticket promedio</CardDescription>
                <CardTitle className="text-2xl">
                  {report.kpis.averageTicket} {report.currency}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Unidades vendidas</CardDescription>
                <CardTitle className="text-2xl">{report.kpis.totalUnitsSold}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Productos más vendidos</CardTitle>
            </CardHeader>
            <CardContent className="divide-y p-0">
              {report.topProducts.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No hay ventas confirmadas en este período.
                </div>
              ) : (
                report.topProducts.map((p) => (
                  <div key={p.sku} className="flex items-center justify-between px-5 py-3 text-sm">
                    <div>
                      <div className="font-medium">
                        {p.productName} ({p.variantName})
                      </div>
                      <div className="text-xs text-slate-500">SKU: {p.sku}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">
                        {p.revenue} {report.currency}
                      </div>
                      <div className="text-xs text-slate-500">{p.unitsSold} unidades</div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
