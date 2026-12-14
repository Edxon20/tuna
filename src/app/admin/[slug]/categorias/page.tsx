"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Image as ImageIcon, Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  mediaAssetId: string | null;
  imageUrl: string | null;
  _count?: { products: number };
}

interface MediaOption {
  id: string;
  originalFilename: string;
  thumbUrl: string;
}

export default function AdminCategoriesPage() {
  const { slug } = useParams<{ slug: string }>();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaOption[]>([]);
  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [newMediaAssetId, setNewMediaAssetId] = useState<string | null>(null);

  const [editingCat, setEditingCat] = useState<CategoryRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editSortOrder, setEditSortOrder] = useState("0");
  const [savingEdit, setSavingEdit] = useState(false);

  const [pickerTarget, setPickerTarget] = useState<string | null>(null); // "NEW" or category.id
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([
        fetch(`/api/admin/${slug}/categories`),
        fetch(`/api/admin/${slug}/media`),
      ]);
      const cData = await cRes.json();
      const mData = await mRes.json();
      if (cRes.ok) setCategories(cData.categories ?? []);
      if (mRes.ok) setMediaAssets(mData.assets ?? []);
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/admin/${slug}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        sortOrder: Number(sortOrder || 0),
        mediaAssetId: newMediaAssetId,
      }),
    });
    if (res.ok) {
      setName("");
      setSortOrder("0");
      setNewMediaAssetId(null);
      await load();
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCat) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/${slug}/categories/${editingCat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          sortOrder: Number(editSortOrder || 0),
        }),
      });
      if (res.ok) {
        setEditingCat(null);
        await load();
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function assignMedia(assetId: string | null) {
    if (!pickerTarget) return;
    if (pickerTarget === "NEW") {
      setNewMediaAssetId(assetId);
      setPickerTarget(null);
      return;
    }
    await fetch(`/api/admin/${slug}/categories/${pickerTarget}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaAssetId: assetId }),
    });
    setPickerTarget(null);
    await load();
  }

  async function handleUploadFromPicker(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/admin/${slug}/media`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data?.asset?.id) {
        await assignMedia(data.asset.id);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/${slug}/categories/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await load();
    } finally {
      setDeleting(false);
    }
  }

  const newPreviewAsset = mediaAssets.find((a) => a.id === newMediaAssetId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Categorías e Imágenes</h1>
        <p className="text-sm text-slate-600">
          Asigna una imagen a cada categoría (si no eliges una, TUNA muestra una portada por
          defecto) y define su orden en tu tienda.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Agregar categoría</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1 space-y-1.5">
              <Label>Nombre</Label>
              <Input
                required
                placeholder="Ej. Bebidas frías"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="w-24 space-y-1.5">
              <Label>Orden</Label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPickerTarget("NEW")}
              >
                <ImageIcon className="mr-1.5 h-4 w-4" />
                {newPreviewAsset ? "Cambiar imagen" : "Imagen"}
              </Button>
              {newPreviewAsset && (
                <img
                  src={newPreviewAsset.thumbUrl}
                  alt={newPreviewAsset.originalFilename}
                  className="h-9 w-9 rounded-md border object-cover"
                />
              )}
            </div>
            <Button type="submit" className="bg-teal-700 text-white hover:bg-teal-800">
              <Plus className="mr-1.5 h-4 w-4" />
              Crear
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="divide-y p-0">
          {loading ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              <div className="flex items-center gap-3 bg-teal-50/40 px-4 py-3 dark:bg-teal-950/20">
                <TunoAnimated mode="loading" size="sm" />
                <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
                  Tuno está cargando tus categorías...
                </span>
              </div>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-lg" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                  </div>
                  <Skeleton className="h-8 w-20 rounded-md" />
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No hay categorías creadas.
            </div>
          ) : (
            categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPickerTarget(c.id)}
                    title="Cambiar imagen de categoría"
                    className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-slate-100 hover:ring-2 hover:ring-teal-600"
                  >
                    {c.imageUrl ? (
                      <img
                        src={c.imageUrl}
                        alt={c.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-bold text-teal-700">
                        {c.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </button>
                  <div>
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-500">
                      /{c.slug} · Orden: {c.sortOrder} · Productos: {c._count?.products ?? 0}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingCat(c);
                      setEditName(c.name);
                      setEditSortOrder(String(c.sortOrder));
                    }}
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPickerTarget(c.id)}
                  >
                    <ImageIcon className="mr-1.5 h-3.5 w-3.5" />
                    Imagen
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-600"
                    onClick={() => setDeleteTarget(c)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={editingCat !== null} onOpenChange={(o) => !o && setEditingCat(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar categoría</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nombre</Label>
              <Input required value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Orden</Label>
              <Input
                type="number"
                value={editSortOrder}
                onChange={(e) => setEditSortOrder(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingCat(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingEdit} className="bg-teal-700 text-white">
                {savingEdit && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={pickerTarget !== null} onOpenChange={(o) => !o && setPickerTarget(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Imagen de la categoría</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-slate-50 p-3">
              <span className="text-xs text-slate-600">
                Sube desde tu dispositivo o elige del Vault:
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{uploading ? "Subiendo..." : "Subir imagen"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleUploadFromPicker}
                />
              </label>
            </div>
            {mediaAssets.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Tu Vault está vacío. Sube una imagen arriba.
              </p>
            ) : (
              <div className="grid max-h-72 grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
                {mediaAssets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => assignMedia(asset.id)}
                    className="overflow-hidden rounded-lg border bg-slate-100 text-left hover:ring-2 hover:ring-teal-700"
                  >
                    <div className="aspect-square">
                      <img
                        src={asset.thumbUrl}
                        alt={asset.originalFilename}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="truncate bg-white px-2 py-1 text-[11px] text-slate-600">
                      {asset.originalFilename}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`¿Eliminar categoría "${deleteTarget?.name ?? ""}"?`}
        description="Los productos de esta categoría no se borran; pasarán a 'Sin categoría'."
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
