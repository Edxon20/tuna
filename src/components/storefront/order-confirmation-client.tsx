"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Currency } from "@prisma/client";
import { Check, CheckCircle2, Copy, ExternalLink, MessageCircle } from "lucide-react";
import { PriceDisplay } from "@/components/storefront/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function OrderConfirmationClient({
  slug,
  storeName,
  order,
  whatsappUrl,
  whatsappText,
}: {
  slug: string;
  storeName: string;
  order: {
    orderCode: string;
    status: string;
    currency: Currency;
    secondaryCurrency: Currency | null;
    exchangeRateSnapshot: string | null;
    totalAmount: string;
    totalSecondaryAmount: string | null;
    items: Array<{
      id: string;
      productNameSnapshot: string;
      variantNameSnapshot: string;
      confirmedQty: number;
      lineTotal: string;
    }>;
  };
  whatsappUrl: string;
  whatsappText: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Card className="shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">
            ¡Pedido {order.orderCode} registrado!
          </CardTitle>
          <CardDescription>
            Tu solicitud ya llegó al buzón de <strong>{storeName}</strong>. Envía el mensaje por
            WhatsApp para coordinar el pago y la entrega.
          </CardDescription>
          <div className="pt-2">
            <Badge variant="secondary">
              {order.status === "PENDING_CONFIRMATION"
                ? "Pendiente por confirmar"
                : order.status === "CONFIRMED"
                  ? "Confirmado"
                  : "Cancelado"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1"
            >
              <Button className="w-full bg-emerald-600 py-5 text-base text-white hover:bg-emerald-700">
                <MessageCircle className="mr-2 h-5 w-5" />
                Enviar pedido por WhatsApp
                <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            </a>
            <Button type="button" variant="outline" className="py-5" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="mr-2 h-4 w-4 text-emerald-600" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="mr-2 h-4 w-4" />
                  Copiar resumen
                </>
              )}
            </Button>
          </div>

          <div className="rounded-xl border bg-slate-50/70 p-4 space-y-2.5">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.confirmedQty}x {item.productNameSnapshot}{" "}
                  <span className="text-slate-500">({item.variantNameSnapshot})</span>
                </span>
                <PriceDisplay
                  amount={item.lineTotal}
                  currency={order.currency}
                  secondaryCurrency={order.secondaryCurrency}
                  exchangeRate={order.exchangeRateSnapshot}
                  className="text-right"
                />
              </div>
            ))}
            <div className="flex items-center justify-between border-t pt-2.5">
              <span className="font-semibold">Total</span>
              <PriceDisplay
                amount={order.totalAmount}
                currency={order.currency}
                secondaryCurrency={order.secondaryCurrency}
                exchangeRate={order.exchangeRateSnapshot}
                className="text-right text-lg"
              />
            </div>
          </div>

          <div className="text-center">
            <Link href={`/${slug}`} className="text-sm font-medium text-teal-700 hover:underline">
              Volver a {storeName}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
