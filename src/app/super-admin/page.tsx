"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

interface MetricsData {
  tenantsByStatus: { TRIAL: number; ACTIVE: number; SUSPENDED: number };
  ordersCount: number;
  gmvByCurrency: Record<string, string>;
  platformStorage: { usedBytes: number; quotaBytes: number };
  bcv: { rate: string; source: string; fetchedAt: string; isStale: boolean } | null;
}

export default function SuperAdminMetricsPage() {
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/metrics");
      const json = await res.json();
      if (res.ok) setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function handleSyncBcv() {
    setSyncing(true);
    try {
      await fetch("/api/super-admin/bcv/sync", { method: "POST" });
      await load();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Control Global TUNA</h1>
          <p className="text-sm text-slate-600">
            Métricas SaaS, GMV por moneda, almacenamiento y sincronización BCV.
          </p>
        </div>
        <Button onClick={handleSyncBcv} disabled={syncing} className="bg-teal-700 hover:bg-teal-800">
          <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
          Sincronizar Tasa BCV
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-teal-600/20 bg-teal-50/50 px-4 py-2.5 dark:border-teal-800/50 dark:bg-teal-950/20">
            <TunoAnimated mode="loading" size="sm" />
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Tuno está cargando las métricas globales...
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-7 w-24" />
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      ) : data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardDescription>Tiendas (Activas / Trial / Susp.)</CardDescription>
              <CardTitle className="text-2xl">
                {data.tenantsByStatus.ACTIVE} / {data.tenantsByStatus.TRIAL} /{" "}
                {data.tenantsByStatus.SUSPENDED}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Pedidos totales</CardDescription>
              <CardTitle className="text-2xl">{data.ordersCount}</CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>GMV Confirmado</CardDescription>
              <CardTitle className="text-lg">
                {Object.entries(data.gmvByCurrency)
                  .map(([curr, amt]) => `${amt} ${curr}`)
                  .join(" · ") || "0.00"}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Tasa BCV en Caché</CardDescription>
              <CardTitle className="text-xl">
                {data.bcv ? `Bs. ${Number(data.bcv.rate).toFixed(2)}` : "Sin tasa"}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}
    </div>
  );
}
