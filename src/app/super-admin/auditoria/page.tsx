"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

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

  useEffect(() => {
    fetch("/api/super-admin/audit-logs")
      .then((r) => r.json())
      .then((d) => {
        if (d.logs) setLogs(d.logs);
      })
      .catch(() => {});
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
          {logs.length === 0 ? (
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
