"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Image as ImageIcon, Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  isFeatured: boolean;
  primaryMediaAssetId: string | null;
  primaryMediaAsset: { id: string; fullUrl: string; thumbUrl: string } | null;
  category: { id: string; name: string } | null;
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    price: string;
    stock: number;
    trackStock: boolean;
  }>;
}

interface MediaAssetOption {
  id: string;
  originalFilename: string;
  thumbUrl: string;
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

export default function AdminProductsPage() {
  const { slug } = useParams<{ slug: string }>();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sku, setSku] = useState("");
  const [variantName, setVariantName] = useState("Estándar");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [newMediaAssetId, setNewMediaAssetId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [storeCountry, setStoreCountry] = useState<"MX" | "VE">("MX");
  const [veRate, setVeRate] = useState<number | null>(null);
  const [priceBs, setPriceBs] = useState("");

  // Image picker modal state: targetProductId === "NEW" or an existing product.id
  const [pickerTarget, setPickerTarget] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Edit product modal state
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editSku, setEditSku] = useState("");
  const [editVariantName, setEditVariantName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editPriceBs, setEditPriceBs] = useState("");
  const [editStock, setEditStock] = useState("0");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, mRes, sRes] = await Promise.all([
        fetch(`/api/admin/${slug}/products?limit=100`),
        fetch(`/api/admin/${slug}/categories`),
        fetch(`/api/admin/${slug}/media`),
        fetch(`/api/admin/${slug}/settings`),
      ]);
      const pData = await pRes.json();
      const cData = await cRes.json();
      const mData = await mRes.json();
      const sData = await sRes.json();
      if (pRes.ok) setProducts(pData.products ?? []);
      if (cRes.ok) setCategories(cData.categories ?? []);
      if (mRes.ok) setMediaAssets(mData.assets ?? []);
      if (sRes.ok && sData?.settings) {
        setStoreCountry(sData.settings.country ?? "MX");
        const r = Number(sData.effectiveExchangeRate?.rate ?? 0);
        setVeRate(Number.isFinite(r) && r > 0 ? r : null);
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/${slug}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          categoryId: categoryId || null,
          primaryMediaAssetId: newMediaAssetId,
          isActive: true,
          isFeatured: false,
          variants: [
            {
              sku: sku.trim(),
              name: variantName.trim() || "Estándar",
              price: Number(price),
              stock: Number(stock || 0),
              trackStock: true,
              attributes: {},
              isActive: true,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "No se pudo crear el producto.");
      } else {
        setName("");
        setSku("");
        setPrice("");
        setNewMediaAssetId(null);
        setShowNew(false);
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(productId: string) {
    await fetch(`/api/admin/${slug}/products/${productId}`, { method: "DELETE" });
    await load();
  }

  function openEditModal(product: ProductRow) {
    const v = product.variants[0];
    setEditingProduct(product);
    setEditName(product.name);
    setEditCategoryId(product.category?.id ?? "");
    setEditSku(v?.sku ?? "");
    setEditVariantName(v?.name ?? "Estándar");
    setEditPrice(v?.price ?? "0");
    setEditPriceBs(
      veRate && v?.price ? (Number(v.price) * veRate).toFixed(2) : ""
    );
    setEditStock(String(v?.stock ?? 0));
    setEditError(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    setEditSaving(true);
    setEditError(null);
    try {
      const firstVariant = editingProduct.variants[0];
      const res = await fetch(`/api/admin/${slug}/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          categoryId: editCategoryId || null,
          variants: firstVariant
            ? [
                {
                  id: firstVariant.id,
                  sku: editSku.trim(),
                  name: editVariantName.trim() || "Estándar",
                  price: Number(editPrice),
                  stock: Number(editStock || 0),
                  trackStock: firstVariant.trackStock,
                  attributes: {},
                  isActive: true,
                },
              ]
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data?.error?.message ?? "No se pudo actualizar el producto.");
      } else {
        setEditingProduct(null);
        await load();
      }
    } finally {
      setEditSaving(false);
    }
  }

  async function assignMediaToTarget(assetId: string | null) {
    if (!pickerTarget) return;
    if (pickerTarget === "NEW") {
      setNewMediaAssetId(assetId);
      setPickerTarget(null);
      return;
    }

    await fetch(`/api/admin/${slug}/products/${pickerTarget}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ primaryMediaAssetId: assetId }),
    });
    setPickerTarget(null);
    await load();
  }

  async function handleUploadFromPicker(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const optimized = await precompressImageToWebp(file);
      const formData = new FormData();
      formData.append("file", optimized);
      const res = await fetch(`/api/admin/${slug}/media`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data?.asset?.id) {
        await assignMediaToTarget(data.asset.id);
      }
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  const selectedNewAsset = mediaAssets.find((a) => a.id === newMediaAssetId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Catálogo de Productos</h1>
          <p className="text-sm text-slate-600">
            Administra productos, imágenes, variantes por SKU y exporta o importa masivamente.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/admin/${slug}/products/export?format=csv`}>
            <Button variant="outline" size="sm">
              <Download className="mr-1.5 h-4 w-4" />
              Exportar CSV
            </Button>
          </a>
          <a href={`/api/admin/${slug}/products/export?format=json`}>
            <Button variant="outline" size="sm">
              <Download className="mr-1.5 h-4 w-4" />
              JSON
            </Button>
          </a>
          <Link href={`/admin/${slug}/productos/importar`}>
            <Button variant="outline" size="sm">
              <Upload className="mr-1.5 h-4 w-4" />
              Importar
            </Button>
          </Link>
          <Button
            size="sm"
            className="bg-teal-700 hover:bg-teal-800"
            onClick={() => setShowNew((v) => !v)}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo producto
          </Button>
        </div>
      </div>

      {showNew && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Crear producto</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Nombre</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Categoría</Label>
                <select
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>SKU</Label>
                <Input required value={sku} onChange={(e) => setSku(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Variante</Label>
                <Input value={variantName} onChange={(e) => setVariantName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{storeCountry === "VE" ? "Precio (USD $)" : "Precio"}</Label>
                <Input
                  type="number"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPrice(val);
                    if (veRate && val !== "") {
                      setPriceBs((Number(val) * veRate).toFixed(2));
                    } else {
                      setPriceBs("");
                    }
                  }}
                />
              </div>
              {storeCountry === "VE" && veRate && (
                <div className="space-y-1.5">
                  <Label>Precio (Bs. · Tasa {veRate.toFixed(2)})</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={priceBs}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPriceBs(val);
                      if (val !== "") {
                        setPrice((Number(val) / veRate).toFixed(2));
                      } else {
                        setPrice("");
                      }
                    }}
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Stock inicial</Label>
                <Input
                  type="number"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3 sm:col-span-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPickerTarget("NEW")}
                >
                  <ImageIcon className="mr-1.5 h-4 w-4" />
                  {selectedNewAsset ? "Cambiar imagen" : "Elegir o subir imagen"}
                </Button>
                {selectedNewAsset && (
                  <img
                    src={selectedNewAsset.thumbUrl}
                    alt={selectedNewAsset.originalFilename}
                    className="h-10 w-10 rounded-md border object-cover"
                  />
                )}
              </div>
              {error && <p className="text-sm text-red-600 sm:col-span-3">{error}</p>}
              <div className="sm:col-span-3">
                <Button type="submit" disabled={saving} className="bg-teal-700 hover:bg-teal-800">
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Guardar producto
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Cargando catálogo...</div>
          ) : products.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No hay productos todavía. Crea el primero o importa un CSV.
            </div>
          ) : (
            <div className="divide-y">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPickerTarget(p.id)}
                      title="Cambiar imagen del producto"
                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-slate-100 hover:ring-2 hover:ring-teal-600"
                    >
                      {p.primaryMediaAsset ? (
                        <img
                          src={p.primaryMediaAsset.thumbUrl}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-slate-400" />
                      )}
                    </button>
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-slate-900">
                        {p.name}
                        {!p.isActive && <Badge variant="secondary">Archivado</Badge>}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {p.category?.name ?? "Sin categoría"} ·{" "}
                        {p.variants
                          .map((v) => `${v.sku} (${v.name}: ${v.price} | Stock: ${v.stock})`)
                          .join(" · ")}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(p)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPickerTarget(p.id)}
                    >
                      <ImageIcon className="mr-1.5 h-3.5 w-3.5" />
                      Imagen
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-600"
                      onClick={() => handleDelete(p.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={editingProduct !== null} onOpenChange={(o) => !o && setEditingProduct(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar producto</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Nombre del producto</Label>
              <Input required value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Categoría</Label>
              <select
                className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                value={editCategoryId}
                onChange={(e) => setEditCategoryId(e.target.value)}
              >
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>SKU</Label>
              <Input required value={editSku} onChange={(e) => setEditSku(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Variante</Label>
              <Input
                value={editVariantName}
                onChange={(e) => setEditVariantName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{storeCountry === "VE" ? "Precio (USD $)" : "Precio"}</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={editPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditPrice(val);
                  if (veRate && val !== "") {
                    setEditPriceBs((Number(val) * veRate).toFixed(2));
                  } else {
                    setEditPriceBs("");
                  }
                }}
              />
            </div>
            {storeCountry === "VE" && veRate && (
              <div className="space-y-1.5">
                <Label>Precio (Bs. · Tasa {veRate.toFixed(2)})</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editPriceBs}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditPriceBs(val);
                    if (val !== "") {
                      setEditPrice((Number(val) / veRate).toFixed(2));
                    } else {
                      setEditPrice("");
                    }
                  }}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Stock</Label>
              <Input
                type="number"
                required
                value={editStock}
                onChange={(e) => setEditStock(e.target.value)}
              />
            </div>
            {editError && <p className="text-sm text-red-600 sm:col-span-2">{editError}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setEditingProduct(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={editSaving} className="bg-teal-700 hover:bg-teal-800">
                {editSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar cambios
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={pickerTarget !== null} onOpenChange={(o) => !o && setPickerTarget(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Elegir o subir imagen del producto</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-slate-50 p-3">
              <span className="text-xs text-slate-600">
                Sube una foto desde tu PC/teléfono (se comprime a WebP automáticamente):
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800">
                {uploadingImage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{uploadingImage ? "Subiendo..." : "Subir desde dispositivo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingImage}
                  onChange={handleUploadFromPicker}
                />
              </label>
            </div>

            {mediaAssets.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Tu baúl de medios está vacío. Sube tu primera imagen arriba.
              </p>
            ) : (
              <div className="grid max-h-72 grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
                {mediaAssets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => assignMediaToTarget(asset.id)}
                    className="group overflow-hidden rounded-lg border bg-slate-100 text-left hover:ring-2 hover:ring-teal-700"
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
    </div>
  );
}
