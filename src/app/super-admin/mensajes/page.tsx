"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, MessageSquare, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { TunoAnimated } from "@/components/ui/tuno-animated";

interface TenantOption {
  id: string;
  name: string;
  slug: string;
  status: string;
}

interface SentMessageRow {
  id: string;
  senderName: string;
  senderContact: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
  };
}

const MESSAGE_TEMPLATES = [
  {
    id: "payment",
    label: "Plan vencido / Actualizar pago",
    category: "Aviso de Pago",
    text: "Tu plan en TUNA ha finalizado. Por favor actualiza tu pago para mantener tu tienda 100% activa; mientras tanto, los visitantes solo verán 5 productos y un aviso de mantenimiento.",
    suggestSuspend: true,
  },
  {
    id: "general",
    label: "Aviso general del sistema",
    category: "Comunicado General",
    text: "¡Hola! Hemos agregado mejoras en TUNA para tu tienda. Si necesitas ayuda o soporte, contáctanos directamente.",
    suggestSuspend: false,
  },
  {
    id: "maintenance",
    label: "Mantenimiento programado",
    category: "Mantenimiento",
    text: "Estaremos realizando una breve actualización de mantenimiento en la plataforma. Tus pedidos y catálogo permanecen seguros.",
    suggestSuspend: false,
  },
];

export default function SuperAdminMessagesPage() {
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [messages, setMessages] = useState<SentMessageRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [targetId, setTargetId] = useState<string>("ALL");
  const [categoryLabel, setCategoryLabel] = useState("Comunicado General");
  const [messageText, setMessageText] = useState("");
  const [suspendTenant, setSuspendTenant] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, mRes] = await Promise.all([
        fetch("/api/super-admin/tenants"),
        fetch("/api/super-admin/messages"),
      ]);
      if (tRes.ok) {
        const tData = await tRes.json();
        setTenants(tData.tenants ?? []);
      }
      if (mRes.ok) {
        const mData = await mRes.json();
        setMessages(mData.messages ?? []);
      }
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

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/super-admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: targetId,
          senderContact: categoryLabel,
          message: messageText.trim(),
          suspendTenant: targetId !== "ALL" ? suspendTenant : false,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessageText("");
        setSuspendTenant(false);
        setFeedback(`Mensaje enviado (${data.sentCount} ${data.sentCount === 1 ? "tienda" : "tiendas"}).`);
        await load();
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Centro de Mensajes y Avisos</h1>
        <p className="text-sm text-slate-600">
          Envía comunicados generales a todas las tiendas o avisos de pago/vencimiento a una tienda específica.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-teal-700" />
            Nuevo mensaje o aviso del sistema
          </CardTitle>
          <CardDescription>
            El mensaje aparecerá en la sección Mensajes del panel de la tienda seleccionada.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSend} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {MESSAGE_TEMPLATES.map((tpl) => (
                <Button
                  key={tpl.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setMessageText(tpl.text);
                    setCategoryLabel(tpl.category);
                    if (targetId !== "ALL") {
                      setSuspendTenant(tpl.suggestSuspend);
                    }
                  }}
                >
                  {tpl.label}
                </Button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Destinatario</Label>
                <select
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  value={targetId}
                  onChange={(e) => {
                    setTargetId(e.target.value);
                    if (e.target.value === "ALL") setSuspendTenant(false);
                  }}
                >
                  <option value="ALL">Todas las tiendas (Mensaje general)</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (/{t.slug}) · {t.status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Tipo de aviso</Label>
                <select
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  value={categoryLabel}
                  onChange={(e) => setCategoryLabel(e.target.value)}
                >
                  <option value="Comunicado General">Comunicado General</option>
                  <option value="Aviso de Pago">Aviso de Pago / Plan vencido</option>
                  <option value="Mantenimiento">Mantenimiento</option>
                  <option value="Soporte Oficial">Soporte Oficial</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Mensaje *</Label>
              <Textarea
                required
                rows={3}
                placeholder="Escribe el comunicado o aviso para el dueño de la tienda..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
              />
            </div>

            {targetId !== "ALL" && (
              <label className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={suspendTenant}
                  onChange={(e) => setSuspendTenant(e.target.checked)}
                />
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Suspender tienda por falta de pago (los visitantes verán máximo 5 productos y el aviso de mantenimiento de Tuno)
                </span>
              </label>
            )}

            {feedback && (
              <div className="flex items-center gap-2 text-sm font-medium text-teal-700">
                <CheckCircle2 className="h-4 w-4" />
                {feedback}
              </div>
            )}

            <Button type="submit" disabled={sending} className="bg-teal-700 text-white hover:bg-teal-800">
              {sending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Enviar mensaje
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Historial de mensajes enviados</CardTitle>
        </CardHeader>
        <CardContent className="divide-y p-0">
          {loading ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              <div className="flex items-center gap-3 bg-teal-50/40 px-4 py-3 dark:bg-teal-950/20">
                <TunoAnimated mode="loading" size="sm" />
                <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
                  Tuno está cargando el historial de mensajes...
                </span>
              </div>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2 px-5 py-3.5">
                  <Skeleton className="h-4 w-52" />
                  <Skeleton className="h-3.5 w-full" />
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No has enviado mensajes todavía.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="space-y-1 px-5 py-3.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    <span>{m.tenant.name}</span>
                    <Badge variant="outline" className="text-[11px]">
                      {m.senderContact}
                    </Badge>
                    <Badge variant={m.isRead ? "secondary" : "default"} className="text-[11px]">
                      {m.isRead ? "Leído" : "Pendiente"}
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-500">
                    {new Date(m.createdAt).toLocaleString("es-VE", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">{m.message}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
