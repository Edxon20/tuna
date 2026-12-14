"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function TunoHelpDialog({
  open,
  onOpenChange,
  slug,
  country,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  country: string;
}) {
  const isVenezuela = country === "VE";

  const tips = [
    {
      title: "1. Sube tu logo, diseño y redes",
      desc: "En Apariencia puedes subir tu logo, elegir entre los 3 diseños adaptados a móvil, aplicar paletas sugeridas por rubro y activar TikTok, Instagram, WhatsApp, YouTube o Twitch.",
      href: `/admin/${slug}/apariencia`,
      cta: "Ir a Apariencia",
    },
    {
      title: "2. Carga productos rápido (o desde Excel)",
      desc: "Puedes crear productos uno por uno en Productos o subir un archivo .xlsx, .csv o .json desde Importar CSV/JSON.",
      href: `/admin/${slug}/productos`,
      cta: "Ir a Productos",
    },
    {
      title: "3. Confirma pedidos en el Buzón",
      desc: "Los pedidos nuevos llegan al Buzón sin descontar stock. Ajusta cantidades si hace falta, confirma para descontar inventario y descarga el comprobante PDF.",
      href: `/admin/${slug}/buzon`,
      cta: "Abrir Buzón",
    },
    isVenezuela
      ? {
          title: "4. Moneda y Tasa BCV (Venezuela)",
          desc: "En Configuración puedes elegir precios base en 1 USD o 1 EUR con tasa BCV automática, o activar tu tasa manual personalizada.",
          href: `/admin/${slug}/configuracion`,
          cta: "Configurar tasa",
        }
      : {
          title: "4. Moneda y WhatsApp de tu tienda",
          desc: "Tu tienda muestra automáticamente precios en la moneda local de tu país. En Configuración puedes ajustar tu número de WhatsApp y el formato de los pedidos.",
          href: `/admin/${slug}/configuracion`,
          cta: "Ir a Configuración",
        },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <img
              src="/brand/tuno-wave.jpg"
              alt="Tuno ayuda"
              className="h-14 w-14 shrink-0 rounded-full border border-teal-600/25 bg-white object-cover shadow-xs"
            />
            <div>
              <DialogTitle className="flex items-center gap-1.5 text-lg">
                <HelpCircle className="h-4 w-4 text-teal-700" />
                ¡Hola! Soy Tuno, tu guía rápida
              </DialogTitle>
              <DialogDescription>
                Aquí tienes los atajos clave para sacarle el máximo provecho a tu tienda.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 pt-2">
          {tips.map((tip) => (
            <div
              key={tip.title}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">{tip.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {tip.desc}
              </p>
              <div className="mt-2.5">
                <Link href={tip.href} onClick={() => onOpenChange(false)}>
                  <Button size="sm" variant="outline" className="h-7 text-xs">
                    {tip.cta}
                    <ArrowRight className="ml-1.5 h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
