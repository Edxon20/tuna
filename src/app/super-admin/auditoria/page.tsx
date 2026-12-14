"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  createdAt: string;
  tenant: { slug: string; name: string } | null;
  actorUser: { name: string; email: string } | null;
}

export default function SuperAdminAuditPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/super-admin/audit-logs")
      .then((r) => r.json())
      .then((d) => {
        if (active && d.logs) setLogs(d.logs);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Registro de Auditoría</h1>
        <p className="text-sm text-slate-600">
          Eventos críticos de impersonación, sincronización BCV, cambios de estado y ventas.
        </p>
      </div>

      <Card>
        <CardContent className="divide-y p-0">
          {loading ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              <div className="flex items-center gap-3 bg-teal-50/40 px-4 py-3 dark:bg-teal-950/20">
                <TunoAnimated mode="loading" size="sm" />
                <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
                  Tuno está cargando el registro de auditoría...
                </span>
              </div>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <Skeleton className="h-3 w-40" />
                </div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No hay eventos registrados aún.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between px-5 py-3 text-sm">
                <div>
                  <span className="font-semibold text-slate-900">{log.action}</span> ·{" "}
                  <span className="text-slate-600">{log.entityType}</span>
                  {log.tenant && (
                    <span className="ml-2 text-xs text-teal-700">({log.tenant.slug})</span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  {log.actorUser?.email ?? "Sistema"} ·{" "}
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
