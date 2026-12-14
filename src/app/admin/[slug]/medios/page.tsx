"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Eraser, HardDrive, ImageOff, Loader2, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TunoAnimated } from "@/components/ui/tuno-animated";

interface MediaAssetRow {
  id: string;
  originalFilename: string;
  fullUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  totalBytes: number;
}

interface ProductWithMedia {
  id: string;
  name: string;
  primaryMediaAssetId: string | null;
  primaryMediaAsset: { id: string; thumbUrl: string } | null;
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
  const [products, setProducts] = useState<ProductWithMedia[]>([]);
  const [quota, setQuota] = useState({
    usedBytes: 0,
    quotaBytes: 104857600,
    remainingBytes: 104857600,
  });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: "asset" | "product" | "detach_and_delete";
    id: string;
    assetId?: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, pRes] = await Promise.all([
        fetch(`/api/admin/${slug}/media`),
        fetch(`/api/admin/${slug}/products?limit=100`),
      ]);
      const mData = await mRes.json();
      const pData = await pRes.json();
      if (mRes.ok) {
        setAssets(mData.assets ?? []);
        if (mData.quota) setQuota(mData.quota);
      }
      if (pRes.ok) {
        setProducts(pData.products ?? []);
      }
    } finally {
      setLoading(false);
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

  async function handleExecuteDelete() {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      if (deleteConfirm.type === "asset") {
        await fetch(`/api/admin/${slug}/media/${deleteConfirm.id}`, { method: "DELETE" });
      } else if (deleteConfirm.type === "product") {
        await fetch(`/api/admin/${slug}/products/${deleteConfirm.id}`, { method: "DELETE" });
      } else if (deleteConfirm.type === "detach_and_delete") {
        await fetch(`/api/admin/${slug}/products/${deleteConfirm.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ primaryMediaAssetId: null }),
        });
        if (deleteConfirm.assetId) {
          await fetch(`/api/admin/${slug}/media/${deleteConfirm.assetId}`, {
            method: "DELETE",
          });
        }
      }
      setDeleteConfirm(null);
      await load();
    } finally {
      setDeleting(false);
    }
  }

  const usedPct = Math.min(100, Math.round((quota.usedBytes / Math.max(1, quota.quotaBytes)) * 100));
  const usedAssetIds = new Set(
    products.map((p) => p.primaryMediaAssetId).filter((v): v is string => Boolean(v))
  );
  const productsWithImages = products.filter((p) => Boolean(p.primaryMediaAsset));
  const unusedAssets = assets.filter((a) => !usedAssetIds.has(a.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vault de Medios WebP</h1>
          <p className="text-sm text-slate-600">
            Tu bóveda central de imágenes: cada foto subida se comprime automáticamente a WebP para
            que tu tienda cargue al instante.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setCleanupOpen(true)}>
            <Eraser className="mr-1.5 h-4 w-4" />
            Limpiar almacenamiento
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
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
      </div>

      <Card>
        <CardHeader className="space-y-2 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <HardDrive className="h-4 w-4 text-teal-700" />
              Espacio del Vault: {(quota.usedBytes / (1024 * 1024)).toFixed(2)} MiB /{" "}
              {(quota.quotaBytes / (1024 * 1024)).toFixed(0)} MiB ({usedPct}%)
            </CardTitle>
            <span className="text-xs text-slate-500">
              Si eliminas imágenes, ese espacio regresa de inmediato a tu cuenta.
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-teal-700 transition-all" style={{ width: `${usedPct}%` }} />
          </div>
        </CardHeader>
      </Card>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-teal-600/20 bg-teal-50/50 px-4 py-2.5 dark:border-teal-800/50 dark:bg-teal-950/20">
            <TunoAnimated mode="loading" size="sm" />
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Tuno está cargando tu Vault WebP...
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-square w-full rounded-none" />
                <div className="space-y-2 p-3">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {assets.map((asset) => {
          const inUse = usedAssetIds.has(asset.id);
          return (
            <Card key={asset.id} className="overflow-hidden">
              <div className="relative aspect-square bg-slate-100">
                <img
                  src={asset.thumbUrl}
                  alt={asset.originalFilename}
                  className="h-full w-full object-cover"
                />
                <Badge
                  variant={inUse ? "default" : "secondary"}
                  className="absolute left-2 top-2 text-[10px]"
                >
                  {inUse ? "En uso" : "Sin usar"}
                </Badge>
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
                  onClick={() =>
                    setDeleteConfirm({
                      type: "asset",
                      id: asset.id,
                      label: asset.originalFilename,
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </CardContent>
            </Card>
          );
        })}
        </div>
      )}

      <Dialog open={cleanupOpen} onOpenChange={setCleanupOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Asistente para limpiar almacenamiento</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="detach" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="detach">Quitar fotos ({productsWithImages.length})</TabsTrigger>
              <TabsTrigger value="unused">Sin usar ({unusedAssets.length})</TabsTrigger>
              <TabsTrigger value="products">Borrar productos ({products.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="detach" className="max-h-80 space-y-2 overflow-y-auto pt-3">
              {productsWithImages.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No hay productos con imágenes asignadas.
                </p>
              ) : (
                productsWithImages.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={p.primaryMediaAsset!.thumbUrl}
                        alt={p.name}
                        className="h-10 w-10 rounded-md object-cover"
                      />
                      <span className="text-sm font-medium">{p.name}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600"
                      onClick={() =>
                        setDeleteConfirm({
                          type: "detach_and_delete",
                          id: p.id,
                          assetId: p.primaryMediaAsset!.id,
                          label: `la imagen de "${p.name}"`,
                        })
                      }
                    >
                      <ImageOff className="mr-1.5 h-3.5 w-3.5" />
                      Quitar y liberar
                    </Button>
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent value="unused" className="max-h-80 space-y-2 overflow-y-auto pt-3">
              {unusedAssets.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Todas tus imágenes están asignadas a algún producto o categoría.
                </p>
              ) : (
                unusedAssets.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={a.thumbUrl}
                        alt={a.originalFilename}
                        className="h-10 w-10 rounded-md object-cover"
                      />
                      <div>
                        <div className="text-sm font-medium">{a.originalFilename}</div>
                        <div className="text-xs text-slate-500">
                          {(a.totalBytes / 1024).toFixed(1)} KB
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        setDeleteConfirm({
                          type: "asset",
                          id: a.id,
                          label: a.originalFilename,
                        })
                      }
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Eliminar
                    </Button>
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent value="products" className="max-h-80 space-y-2 overflow-y-auto pt-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-lg border p-2.5"
                >
                  <span className="text-sm font-medium">{p.name}</span>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      setDeleteConfirm({
                        type: "product",
                        id: p.id,
                        label: `el producto "${p.name}"`,
                      })
                    }
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Eliminar producto
                  </Button>
                </div>
              ))}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={deleteConfirm !== null}
        onOpenChange={(o) => !o && setDeleteConfirm(null)}
        title={`¿Estás seguro de eliminar ${deleteConfirm?.label ?? "esto"}?`}
        description="Esta acción liberará el espacio correspondiente en tu Vault WebP."
        loading={deleting}
        onConfirm={handleExecuteDelete}
      />
    </div>
  );
}
