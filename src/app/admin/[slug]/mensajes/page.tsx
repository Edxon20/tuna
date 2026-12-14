"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, MailOpen, MessageSquare, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

type StoreMessageItem = {
  id: string;
  senderName: string;
  senderContact: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export default function AdminMessagesPage() {
  const { slug } = useParams<{ slug: string }>();
  const [messages, setMessages] = useState<StoreMessageItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<StoreMessageItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/${slug}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/${slug}/messages`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setMessages(data.messages ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  async function toggleRead(item: StoreMessageItem) {
    const res = await fetch(`/api/admin/${slug}/messages/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead: !item.isRead }),
    });
    if (res.ok) {
      await load();
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/${slug}/messages/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteTarget(null);
        await load();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mensajes del Sistema</h1>
          <p className="text-sm text-slate-600">
            Alertas, avisos y comunicados enviados por el Super Admin de TUNA.
          </p>
        </div>
        <Badge variant="secondary" className="text-xs">
          {unreadCount} sin leer
        </Badge>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-xl border border-teal-600/20 bg-teal-50/50 px-4 py-2.5 dark:border-teal-800/50 dark:bg-teal-950/20">
            <TunoAnimated mode="loading" size="sm" />
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Tuno está cargando tus mensajes...
            </span>
          </div>
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="space-y-2 pb-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-3 w-56" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : messages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <MessageSquare className="h-8 w-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-700">Aún no tienes mensajes del sistema</p>
            <p className="text-xs text-slate-500">
              Cuando el Super Admin de TUNA envíe un aviso o alerta para tu tienda, aparecerá aquí.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {messages.map((item) => (
            <Card
              key={item.id}
              className={item.isRead ? "opacity-85" : "border-teal-600/50 bg-teal-50/40"}
            >
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <span>{item.senderName}</span>
                      {!item.isRead && (
                        <Badge className="bg-teal-700 text-white">Nuevo</Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs">
                      Contacto: <strong className="text-slate-700">{item.senderContact}</strong> ·{" "}
                      {new Date(item.createdAt).toLocaleString("es-VE", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleRead(item)}
                      className="text-xs"
                    >
                      {item.isRead ? (
                        <>
                          <MailOpen className="mr-1.5 h-3.5 w-3.5" />
                          Marcar pendiente
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-teal-700" />
                          Marcar leído
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-slate-800">{item.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open: boolean) => {
          if (!open) setDeleteTarget(null);
        }}
        title="¿Eliminar mensaje?"
        description={`Se eliminará permanentemente el mensaje de ${deleteTarget?.senderName ?? "este cliente"}.`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
