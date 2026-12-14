"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Image as ImageIcon, Loader2, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";
import { TunoToast } from "@/components/ui/tuno-toast";

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  isFeatured: boolean;
  model3dUrl?: string | null;
  isPremium3d?: boolean;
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
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sku, setSku] = useState("");
  const [skuTouched, setSkuTouched] = useState(false);
  const [showCodeHelp, setShowCodeHelp] = useState(false);
  const [showEditCodeHelp, setShowEditCodeHelp] = useState(false);
  const [variantName, setVariantName] = useState("Estándar");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [trackStock, setTrackStock] = useState(true);
  const [extraVariants, setExtraVariants] = useState<
    Array<{ sku: string; name: string; price: string; stock: string }>
  >([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [newMediaAssetId, setNewMediaAssetId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createdToastName, setCreatedToastName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [storeCountry, setStoreCountry] = useState<"MX" | "VE">("MX");
  const [veRate, setVeRate] = useState<number | null>(null);
  const [isManualRate, setIsManualRate] = useState(false);
  const [priceBs, setPriceBs] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCatId, setFilterCatId] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<10 | 20 | 50 | 100>(10);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/admin/${slug}/categories`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/admin/${slug}/media`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/admin/${slug}/settings`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([cData, mData, sData]) => {
        if (!active) return;
        if (cData?.categories) setCategories(cData.categories);
        if (mData?.assets) setMediaAssets(mData.assets);
        if (sData?.settings) {
          setStoreCountry(sData.settings.country ?? "MX");
          setIsManualRate(Boolean(sData.settings.useManualExchangeRate));
          const r = Number(sData.effectiveExchangeRate?.rate ?? 0);
          setVeRate(Number.isFinite(r) && r > 0 ? r : null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [slug]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (filterCatId !== "all") params.set("categoryId", filterCatId);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const pRes = await fetch(`/api/admin/${slug}/products?${params.toString()}`);
      const pData = await pRes.json();
      if (pRes.ok) {
        setProducts(pData.products ?? []);
        setTotalProducts(pData.pagination?.total ?? 0);
        setTotalPages(Math.max(1, pData.pagination?.totalPages ?? 1));
      }
    } finally {
      setLoading(false);
    }
  }, [slug, page, pageSize, filterCatId, searchQuery]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, searchQuery ? 250 : 0);
    return () => clearTimeout(id);
  }, [load, searchQuery]);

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
          description: description.trim() || null,
          categoryId: categoryId || null,
          primaryMediaAssetId: newMediaAssetId,
          isActive: true,
          isFeatured,
          variants: [
            {
              sku: sku.trim(),
              name: variantName.trim() || "Estándar",
              price: Number(price),
              stock: Number(stock || 0),
              trackStock,
              attributes: {},
              isActive: true,
            },
            ...extraVariants
              .filter((ev) => ev.sku.trim() && ev.price !== "")
              .map((ev) => ({
                sku: ev.sku.trim(),
                name: ev.name.trim() || "Variante",
                price: Number(ev.price),
                stock: Number(ev.stock || 0),
                trackStock,
                attributes: {},
                isActive: true,
              })),
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "No se pudo crear el producto.");
      } else {
        const createdName = name.trim();
        setCreatedToastName(createdName);
        setTimeout(() => setCreatedToastName((curr) => (curr === createdName ? null : curr)), 2600);
        setName("");
        setDescription("");
        setSku("");
        setSkuTouched(false);
        setPrice("");
        setPriceBs("");
        setIsFeatured(false);
        setTrackStock(true);
        setExtraVariants([]);
        setNewMediaAssetId(null);
        setShowNew(false);
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/${slug}/products/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await load();
    } finally {
      setDeleting(false);
    }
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
            Administra productos, imágenes, tamaños por código y exporta o importa masivamente.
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
                <Input
                  required
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!skuTouched) {
                      const auto = val
                        .normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "")
                        .toUpperCase()
                        .replace(/[^A-Z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, "")
                        .slice(0, 14);
                      setSku(auto ? `${auto}-01` : "");
                    }
                  }}
                />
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
                <Label className="flex items-center gap-1.5">
                  <span>Código (autogenerado, editable)</span>
                  <button
                    type="button"
                    onClick={() => setShowCodeHelp((v) => !v)}
                    aria-label="¿Qué es el código?"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700 hover:bg-teal-700 hover:text-white dark:bg-slate-700 dark:text-slate-200"
                  >
                    ?
                  </button>
                </Label>
                {showCodeHelp && (
                  <p className="rounded-lg border border-teal-600/20 bg-teal-50/70 px-2.5 py-1.5 text-[11px] text-teal-900 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                    Es el identificador único de cada producto o tamaño en tu inventario (ej. TORTA-01). Se crea solo, pero puedes editarlo si ya usas códigos propios.
                  </p>
                )}
                <Input
                  required
                  value={sku}
                  onChange={(e) => {
                    setSkuTouched(true);
                    setSku(e.target.value);
                  }}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-3">
                <Label>Descripción corta (opcional)</Label>
                <Input
                  placeholder="Ej. Elaborada al día con ingredientes frescos..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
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

              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:col-span-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      ¿Este producto tiene varios tamaños o presentaciones?
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Agrega aquí los tamaños adicionales (ej. 1/2 kg, 1 kg, 2 kg) con su propio código y precio.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setExtraVariants((prev) => [
                        ...prev,
                        {
                          sku: sku.trim() ? `${sku.trim()}-${prev.length + 2}` : "",
                          name: "",
                          price: "",
                          stock: "10",
                        },
                      ])
                    }
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Agregar tamaño / variante
                  </Button>
                </div>

                {extraVariants.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {extraVariants.map((ev, idx) => (
                      <div
                        key={idx}
                        className="grid items-end gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-12 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="space-y-1 sm:col-span-4">
                          <Label className="text-[11px]">Tamaño / Variante *</Label>
                          <Input
                            required
                            placeholder="Ej. 1 kg o Mediana"
                            value={ev.name}
                            onChange={(e) =>
                              setExtraVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, name: e.target.value } : row
                                )
                              )
                            }
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-3">
                          <Label
                            className="text-[11px]"
                            title="Código único para identificar este tamaño en tu inventario"
                          >
                            Código *
                          </Label>
                          <Input
                            required
                            placeholder="TORTA-A-2"
                            value={ev.sku}
                            onChange={(e) =>
                              setExtraVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, sku: e.target.value } : row
                                )
                              )
                            }
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <Label className="text-[11px]">Precio *</Label>
                          <Input
                            type="number"
                            step="0.01"
                            required
                            placeholder="25.00"
                            value={ev.price}
                            onChange={(e) =>
                              setExtraVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, price: e.target.value } : row
                                )
                              )
                            }
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <Label className="text-[11px]">Stock</Label>
                          <Input
                            type="number"
                            value={ev.stock}
                            onChange={(e) =>
                              setExtraVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, stock: e.target.value } : row
                                )
                              )
                            }
                          />
                        </div>
                        <div className="flex justify-end sm:col-span-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="text-red-600"
                            onClick={() =>
                              setExtraVariants((prev) => prev.filter((_, i) => i !== idx))
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={trackStock}
                    onChange={(e) => setTrackStock(e.target.checked)}
                  />
                  Controlar inventario (desactiva para pedidos bajo encargo)
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  Destacar en portada
                </label>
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

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar producto o código..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <select
          className="rounded-md border bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          value={filterCatId}
          onChange={(e) => {
            setFilterCatId(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Cantidad por página"
          className="rounded-md border bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value) as 10 | 20 | 50 | 100);
            setPage(1);
          }}
        >
          <option value={10}>Mostrar 10</option>
          <option value={20}>Mostrar 20</option>
          <option value={50}>Mostrar 50</option>
          <option value={100}>Mostrar 100</option>
        </select>
        {storeCountry === "VE" && isManualRate && veRate && (
          <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-800">
            Tasa manual activa: Bs. {veRate.toFixed(2)}
          </Badge>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              <div className="flex items-center gap-3 bg-teal-50/40 px-4 py-3 dark:bg-teal-950/20">
                <TunoAnimated mode="loading" size="sm" />
                <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
                  Tuno está cargando tus productos...
                </span>
              </div>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-center gap-3.5">
                    <Skeleton className="h-12 w-12 rounded-lg" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-44" />
                      <div className="flex gap-2">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-8 w-8 rounded-md" />
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No hay productos todavía. Crea el primero o importa un Excel/CSV.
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
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                        {p.name}
                        {p.isPremium3d && (
                          <Badge className="bg-amber-400 text-[10px] font-bold text-slate-950">
                            3D Premium
                          </Badge>
                        )}
                        {p.isFeatured && <Badge variant="outline">Destacado</Badge>}
                        {!p.isActive && <Badge variant="secondary">Archivado</Badge>}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {p.category?.name ?? "Sin categoría"} ·{" "}
                        {p.variants
                          .map((v) => {
                            const bsLabel =
                              storeCountry === "VE" && veRate
                                ? ` / Bs. ${(Number(v.price) * veRate).toFixed(2)}${isManualRate ? " (Tasa manual)" : ""}`
                                : "";
                            return `${v.sku} (${v.name}: ${v.price}${bsLabel} | Stock: ${v.trackStock ? v.stock : "Bajo pedido"})`;
                          })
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
                      onClick={() => setDeleteTarget(p)}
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

      {totalProducts > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">
            Mostrando{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalProducts)}
            </strong>{" "}
            de <strong className="text-slate-800 dark:text-slate-200">{totalProducts}</strong> productos
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Anterior
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((pNum) => {
                if (totalPages <= 7) return true;
                return (
                  pNum === 1 ||
                  pNum === totalPages ||
                  Math.abs(pNum - page) <= 1
                );
              })
              .map((pNum, idx, arr) => {
                const prev = arr[idx - 1];
                const showGap = prev !== undefined && pNum - prev > 1;
                return (
                  <React.Fragment key={pNum}>
                    {showGap && <span className="px-1 text-slate-400">…</span>}
                    <Button
                      type="button"
                      size="sm"
                      variant={pNum === page ? "default" : "outline"}
                      className={
                        pNum === page
                          ? "bg-teal-700 text-white hover:bg-teal-800"
                          : ""
                      }
                      disabled={loading}
                      onClick={() => setPage(pNum)}
                    >
                      {pNum}
                    </Button>
                  </React.Fragment>
                );
              })}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      <Dialog open={editingProduct !== null} onOpenChange={(o) => !o && setEditingProduct(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar producto</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="grid gap-4 sm:grid-cols-2">
            {editingProduct?.isPremium3d && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 sm:col-span-2">
                <strong>🔒 Modelo 3D Premium gestionado por TUNA:</strong> Puedes editar nombre,
                categoría, descripción, código, precio, stock e imagen, pero el modelo 3D está
                protegido y no es editable.
              </div>
            )}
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
              <Label className="flex items-center gap-1.5">
                <span>Código</span>
                <button
                  type="button"
                  onClick={() => setShowEditCodeHelp((v) => !v)}
                  aria-label="¿Qué es el código?"
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700 hover:bg-teal-700 hover:text-white dark:bg-slate-700 dark:text-slate-200"
                >
                  ?
                </button>
              </Label>
              {showEditCodeHelp && (
                <p className="rounded-lg border border-teal-600/20 bg-teal-50/70 px-2.5 py-1.5 text-[11px] text-teal-900 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                  Identificador único de este producto o variante en tu inventario (ej. TORTA-01).
                </p>
              )}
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
      <ConfirmDeleteDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`¿Eliminar producto "${deleteTarget?.name ?? ""}"?`}
        description="Si nunca tuvo ventas se eliminará definitivamente; si ya tiene pedidos confirmados se archivará para no dañar tus reportes."
        loading={deleting}
        onConfirm={confirmDelete}
      />
      <TunoToast
        visible={Boolean(createdToastName)}
        title="¡Nuevo producto publicado!"
        subtitle={createdToastName ?? undefined}
        pose="celebrate"
      />
    </div>
  );
}
