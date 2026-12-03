"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Currency } from "@prisma/client";
import { ArrowLeft, Loader2, MessageCircle } from "lucide-react";
import { useCart } from "@/components/storefront/cart-provider";
import { PriceDisplay } from "@/components/storefront/price-display";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CheckoutClient({
  slug,
  storeName,
  country,
  currency,
  secondaryCurrency,
  exchangeRate,
}: {
  slug: string;
  storeName: string;
  country: "MX" | "VE";
  currency: Currency;
  secondaryCurrency?: Currency | null;
  exchangeRate?: number | string | null;
}) {
  const router = useRouter();
  const { items, subtotal, clearCart, hydrated } = useCart();
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestNote, setGuestNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/storefront/${slug}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName,
          guestPhone,
          guestNote,
          items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "No se pudo registrar tu pedido.");
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(data.publicStatusUrl);
    } catch {
      setErrorMsg("Error de conexión al enviar tu pedido.");
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-500">
        Cargando tu carrito...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <Card>
          <CardContent className="space-y-4 py-10">
            <p className="text-slate-600">Tu carrito está vacío.</p>
            <Link href={`/${slug}`}>
              <Button style={{ backgroundColor: "var(--tuna-primary)" }} className="text-white">
                Volver a {storeName}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        href={`/${slug}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Seguir comprando
      </Link>

      <div className="grid gap-6 md:grid-cols-5">
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Finalizar pedido</CardTitle>
            <CardDescription>
              Tus datos son recomendados para agilizar la entrega, pero puedes continuar directo a
              WhatsApp si prefieres.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="guestName">Tu nombre (recomendado)</Label>
                <Input
                  id="guestName"
                  placeholder="Ej. Carlos Pérez"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="guestPhone">Tu WhatsApp / Teléfono (recomendado)</Label>
                <Input
                  id="guestPhone"
                  placeholder={country === "VE" ? "+58 414 1234567" : "+52 55 1234 5678"}
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="guestNote">Nota o dirección de entrega (opcional)</Label>
                <Textarea
                  id="guestNote"
                  rows={3}
                  placeholder="Ej. Retiro en tienda a las 4:00 PM / Enviar a..."
                  value={guestNote}
                  onChange={(e) => setGuestNote(e.target.value)}
                />
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="w-full py-5 text-base text-white"
                style={{ backgroundColor: "var(--tuna-primary)" }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generando ticket...
                  </>
                ) : (
                  <>
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Confirmar pedido y abrir WhatsApp
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Resumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {items.map((item) => (
              <div key={item.variantId} className="flex justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {item.qty}x {item.productName}
                  </div>
                  <div className="truncate text-xs text-slate-500">{item.variantName}</div>
                </div>
                <PriceDisplay
                  amount={Number.parseFloat(item.unitPrice) * item.qty}
                  currency={currency}
                  secondaryCurrency={secondaryCurrency}
                  exchangeRate={exchangeRate}
                  className="text-right"
                />
              </div>
            ))}
            <div className="flex items-center justify-between border-t pt-3">
              <span className="font-semibold">Total estimado</span>
              <PriceDisplay
                amount={subtotal.toFixed(2)}
                currency={currency}
                secondaryCurrency={secondaryCurrency}
                exchangeRate={exchangeRate}
                className="text-right text-lg"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
