"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function StorefrontMessages({
  slug,
  storeName,
}: {
  slug: string;
  storeName: string;
}) {
  const [senderName, setSenderName] = useState("");
  const [senderContact, setSenderContact] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    setSent(false);
    try {
      const res = await fetch(`/api/storefront/${slug}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          senderContact,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "No se pudo enviar tu mensaje.");
        return;
      }
      setSent(true);
      setSenderName("");
      setSenderContact("");
      setMessage("");
    } catch {
      setError("Error de conexión al enviar el mensaje.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="mensajes" className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6">
      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MessageSquare className="h-5 w-5" style={{ color: "var(--tuna-primary)" }} />
            Mensajes y Consultas
          </CardTitle>
          <CardDescription>
            ¿Tienes alguna duda o pedido especial para {storeName}? Déjanos un mensaje directo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>¡Mensaje enviado! El equipo de {storeName} lo recibirá en su panel.</span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="msg-name">Tu nombre *</Label>
              <Input
                id="msg-name"
                required
                placeholder="Ej. María González"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="msg-contact">WhatsApp, teléfono o correo *</Label>
              <Input
                id="msg-contact"
                required
                placeholder="Ej. +58 412 1234567"
                value={senderContact}
                onChange={(e) => setSenderContact(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="msg-body">Mensaje *</Label>
              <Textarea
                id="msg-body"
                required
                rows={3}
                placeholder="Cuéntanos qué necesitas o consúltanos disponibilidad..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={sending}
                className="w-full text-white sm:w-auto"
                style={{ backgroundColor: "var(--tuna-primary)" }}
              >
                {sending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Enviar mensaje
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
