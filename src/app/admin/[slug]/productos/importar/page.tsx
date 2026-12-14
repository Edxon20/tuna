"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, Download, Loader2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PreviewResponse {
  summary: {
    totalRows: number;
    validRows: number;
    toCreate: number;
    toUpdate: number;
    errorRows: number;
  };
  canCommit: boolean;
  previewRows: Array<{
    rowNumber: number;
    sku: string;
    productName: string;
    variantName: string;
    price: string;
    stock: number;
    action: "CREATE" | "UPDATE" | "ERROR";
    errorMessage?: string;
  }>;
  validPayload: Array<Record<string, unknown>>;
}

export default function AdminBulkImportPage() {
  const { slug } = useParams<{ slug: string }>();
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setErrorMsg(null);
    setResultMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/admin/${slug}/products/import/preview`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Error al validar el archivo.");
        setPreview(null);
      } else {
        setPreview(data);
      }
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  async function handleCommit() {
    if (!preview?.canCommit) return;
    setCommitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/${slug}/products/import/commit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: preview.validPayload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Error al importar.");
      } else {
        setResultMsg(
          `Importación exitosa: ${data.createdCount} creados, ${data.updatedCount} actualizados.`
        );
        setPreview(null);
      }
    } finally {
      setCommitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/admin/${slug}/productos`}
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a Productos
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Importación Masiva (3 Pasos)</h1>
          <p className="text-sm text-slate-600">
            Sube un archivo CSV o JSON, valida cada fila antes de guardar y haz upsert por SKU.
          </p>
        </div>

        <a href={`/api/admin/${slug}/products/export?format=xlsx`}>
          <Button variant="outline" size="sm">
            <Download className="mr-1.5 h-4 w-4" />
            Descargar plantilla Excel (.xlsx)
          </Button>
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Paso 1: Subir archivo (.xlsx, .csv o .json)</CardTitle>
          <CardDescription>
            Compatible con Excel (.xlsx), Google Sheets (.csv) y JSON. Máximo 5 MB y 1000 filas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-4 text-sm font-medium text-slate-700 hover:bg-slate-100">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span>{loading ? "Validando archivo..." : "Seleccionar archivo Excel, CSV o JSON"}</span>
            <input
              type="file"
              accept=".csv,.json,.xlsx"
              className="hidden"
              disabled={loading}
              onChange={handleFileUpload}
            />
          </label>
        </CardContent>
      </Card>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {resultMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {resultMsg}
        </div>
      )}

      {preview && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Paso 2 y 3: Vista previa y confirmación</CardTitle>
                <CardDescription>
                  Total: {preview.summary.totalRows} · Crear: {preview.summary.toCreate} ·
                  Actualizar: {preview.summary.toUpdate} · Errores: {preview.summary.errorRows}
                </CardDescription>
              </div>
              <Button
                disabled={!preview.canCommit || committing}
                onClick={handleCommit}
                className="bg-teal-700 hover:bg-teal-800"
              >
                {committing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmar e Importar
              </Button>
            </div>
          </CardHeader>
          <CardContent className="divide-y p-0">
            {preview.previewRows.map((row) => (
              <div key={row.rowNumber} className="flex items-center justify-between px-5 py-2.5 text-sm">
                <div>
                  <span className="font-mono text-xs text-slate-500">#{row.rowNumber}</span>{" "}
                  <strong>{row.sku || "SIN-SKU"}</strong> — {row.productName} ({row.variantName})
                  {row.errorMessage && (
                    <div className="text-xs text-red-600">{row.errorMessage}</div>
                  )}
                </div>
                <Badge
                  variant={
                    row.action === "ERROR"
                      ? "destructive"
                      : row.action === "CREATE"
                        ? "default"
                        : "secondary"
                  }
                >
                  {row.action}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-teal-700" />
            Guía rápida: ¿Cómo preparar tu archivo Excel (.xlsx), CSV o JSON?
          </CardTitle>
          <CardDescription>
            Puedes subir hasta <strong>1.000 filas</strong> (máx. 5 MB). Antes de guardar, TUNA te mostrará una vista previa para verificar que no haya errores.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900">
              <p className="font-bold text-slate-900 dark:text-white">1. Columnas obligatorias</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Deben estar siempre presentes: <code className="font-semibold">sku</code> (código único),{" "}
                <code className="font-semibold">product_name</code> (nombre) y{" "}
                <code className="font-semibold">price</code> (precio numérico).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900">
              <p className="font-bold text-slate-900 dark:text-white">2. Columnas opcionales</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                <code>category_name</code> (si no existe se crea sola), <code>variant_name</code>,{" "}
                <code>stock</code>, <code>description</code>, <code>is_active</code>,{" "}
                <code>is_featured</code>, <code>compare_at_price</code>, <code>track_stock</code>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900">
              <p className="font-bold text-slate-900 dark:text-white">3. Varios tamaños</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Para un mismo producto con varios tamaños, repite el mismo{" "}
                <code>product_name</code> (o <code>product_slug</code>) en varias filas, cambiando{" "}
                <code>sku</code>, <code>variant_name</code> y <code>price</code>.
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                Ejemplo CSV / Excel (fila 1 = encabezados)
              </p>
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-3 text-[11px] text-slate-100 dark:border-slate-800">
{`sku,product_name,category_name,variant_name,price,stock
TORTA-A-1,Torta A,Tortas Clásicas,1/2 kg,15.00,10
TORTA-A-2,Torta A,Tortas Clásicas,1 kg,25.00,8`}
              </pre>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                Ejemplo JSON (arreglo de objetos)
              </p>
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-3 text-[11px] text-slate-100 dark:border-slate-800">
{`[
  {
    "sku": "TORTA-A-1",
    "product_name": "Torta A",
    "category_name": "Tortas Clásicas",
    "variant_name": "1/2 kg",
    "price": 15.00,
    "stock": 10
  }
]`}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
