"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MediaAssetRow {
  id: string;
  originalFilename: string;
  fullUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  totalBytes: number;
}

async function precompressImageToWebp(file: File): Promise<File> {
  if (typeof document === "undefined" || !file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.86)
    );
    if (!blob) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

export default function AdminMediaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [assets, setAssets] = useState<MediaAssetRow[]>([]);
  const [quota, setQuota] = useState({ usedBytes: 0, quotaBytes: 104857600, remainingBytes: 104857600 });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/${slug}/media`);
    const data = await res.json();
    if (res.ok) {
      setAssets(data.assets ?? []);
      if (data.quota) setQuota(data.quota);
    }
  }, [slug]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const optimized = await precompressImageToWebp(file);
      const formData = new FormData();
      formData.append("file", optimized);
      const res = await fetch(`/api/admin/${slug}/media`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "No se pudo subir la imagen.");
      } else {
        await load();
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/admin/${slug}/media/${id}`, { method: "DELETE" });
    await load();
  }

  const usedPct = Math.min(100, Math.round((quota.usedBytes / Math.max(1, quota.quotaBytes)) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Biblioteca de Medios WebP</h1>
          <p className="text-sm text-slate-600">
            Compresión automática en navegador y servidor (full + miniatura).
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          <span>{uploading ? "Optimizando..." : "Subir imagen"}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={handleFileChange}
          />
        </label>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">
            Uso de almacenamiento: {(quota.usedBytes / (1024 * 1024)).toFixed(2)} MiB /{" "}
            {(quota.quotaBytes / (1024 * 1024)).toFixed(0)} MiB ({usedPct}%)
          </CardTitle>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-teal-700" style={{ width: `${usedPct}%` }} />
          </div>
        </CardHeader>
      </Card>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {assets.map((asset) => (
          <Card key={asset.id} className="overflow-hidden">
            <div className="aspect-square bg-slate-100">
              <img
                src={asset.thumbUrl}
                alt={asset.originalFilename}
                className="h-full w-full object-cover"
              />
            </div>
            <CardContent className="flex items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <div className="truncate text-xs font-medium">{asset.originalFilename}</div>
                <div className="text-[11px] text-slate-500">
                  {asset.width}x{asset.height} · {(asset.totalBytes / 1024).toFixed(1)} KB
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-red-600"
                onClick={() => handleDelete(asset.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
