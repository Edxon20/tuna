"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminSettingsPage() {
  const { slug } = useParams<{ slug: string }>();
  const [name, setName] = useState("");
  const [country, setCountry] = useState<"MX" | "VE">("VE");
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [whatsappMessageMode, setWhatsappMessageMode] = useState<"FULL_SUMMARY" | "CODE_ONLY">(
    "FULL_SUMMARY"
  );
  const [useManualExchangeRate, setUseManualExchangeRate] = useState(false);
  const [manualExchangeRate, setManualExchangeRate] = useState("");
  const [activeBcvRate, setActiveBcvRate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/${slug}/settings`)
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setName(d.settings.name ?? "");
          setCountry(d.settings.country ?? "VE");
          setCurrency(d.settings.currency === "EUR" ? "EUR" : "USD");
          setWhatsappPhone(d.settings.whatsappPhone ?? "");
          setWhatsappMessageMode(d.settings.whatsappMessageMode ?? "FULL_SUMMARY");
          setUseManualExchangeRate(Boolean(d.settings.useManualExchangeRate));
          setManualExchangeRate(d.settings.manualExchangeRate ?? "");
        }
        if (d.effectiveExchangeRate?.rate) {
          setActiveBcvRate(d.effectiveExchangeRate.rate);
        }
      })
      .catch(() => {});
  }, [slug]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/${slug}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          whatsappPhone,
          whatsappMessageMode,
          ...(country === "VE"
            ? {
                currency,
                useManualExchangeRate,
                manualExchangeRate: manualExchangeRate ? Number(manualExchangeRate) : null,
              }
            : {}),
        }),
      });
      const data = await res.json();
      setMsg(
        res.ok
          ? "Configuración guardada."
          : data?.error?.message ?? "No se pudo guardar."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Configuración de Tienda</h1>
        <p className="text-sm text-slate-600">
          Personaliza el nombre, WhatsApp de pedidos y preferencias de operación de tu tienda.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Operación y Moneda</CardTitle>
          <CardDescription>
            País configurado: <strong>{country}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nombre de la tienda</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>WhatsApp de pedidos</Label>
                <Input
                  required
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Modo de mensaje WhatsApp</Label>
                <select
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                  value={whatsappMessageMode}
                  onChange={(e) =>
                    setWhatsappMessageMode(e.target.value as "FULL_SUMMARY" | "CODE_ONLY")
                  }
                >
                  <option value="FULL_SUMMARY">Resumen completo + Código</option>
                  <option value="CODE_ONLY">Solo código de ticket</option>
                </select>
              </div>
            </div>

            {country === "VE" && (
              <div className="space-y-3 rounded-xl border bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Tasa de Cambio Venezuela ({currency} → Bs.)
                </div>
                <div className="space-y-1.5">
                  <Label>Moneda base de tus precios</Label>
                  <select
                    className="w-full rounded-md border bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "USD" | "EUR")}
                  >
                    <option value="USD">Dólar (1 USD → Bs. BCV)</option>
                    <option value="EUR">Euro (1 EUR → Bs. BCV)</option>
                  </select>
                </div>
                {activeBcvRate && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Tasa efectiva actual:{" "}
                    <strong>
                      1 {currency} = Bs. {Number(activeBcvRate).toFixed(2)}
                    </strong>
                  </p>
                )}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={useManualExchangeRate}
                    onChange={(e) => setUseManualExchangeRate(e.target.checked)}
                  />
                  Usar tasa manual personalizada (en lugar de la tasa BCV automática)
                </label>
                {useManualExchangeRate && (
                  <div className="space-y-1.5">
                    <Label>Tasa manual (Bs. por 1 {currency})</Label>
                    <Input
                      type="number"
                      step="0.0001"
                      value={manualExchangeRate}
                      onChange={(e) => setManualExchangeRate(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}

            {msg && <p className="text-sm text-teal-700">{msg}</p>}

            <Button type="submit" disabled={saving} className="bg-teal-700 hover:bg-teal-800">
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Guardar configuración
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
