"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface CatalogItem {
  id: string;
  title: string;
  description: string | null;
  modelUrl: string;
  previewImageUrl: string | null;
  defaultPrice: string;
  isBuiltIn: boolean;
}

interface TenantOption {
  id: string;
  slug: string;
  storeCode: string;
  name: string;
  country: string;
  currency: string;
  status: string;
  categories: Array<{ id: string; name: string }>;
}

interface AssignedProduct {
  id: string;
  name: string;
  model3dUrl: string | null;
  createdAt: string;
  tenant: { id: string; name: string; slug: string; storeCode: string | null };
  category: { id: string; name: string } | null;
}

export default function SuperAdminAlmacenPremiumPage() {
  const [loading, setLoading] = useState(true);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [assignedProducts, setAssignedProducts] = useState<AssignedProduct[]>([]);

  // Search & selection for assigning
  const [storeSearch, setStoreSearch] = useState("");
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [selectedCatalogId, setSelectedCatalogId] = useState("");
  const [productName, setProductName] = useState("");
  const [productDesc, setProductDesc] = useState("");
  const [price, setPrice] = useState("45.00");
  const [stock, setStock] = useState("15");
  const [categoryId, setCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Upload new 3D model to the vault
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPrice, setNewPrice] = useState("50.00");
  const [newModelUrl, setNewModelUrl] = useState("");
  const [newPreviewUrl, setNewPreviewUrl] = useState("");
  const [uploadingGlb, setUploadingGlb] = useState(false);
  const [creatingItem, setCreatingItem] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/premium-3d", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setCatalogItems(data.catalogItems || []);
        setTenants(data.tenants || []);
        setAssignedProducts(data.assignedProducts || []);
        if (data.catalogItems?.length && !selectedCatalogId) {
          const first = data.catalogItems[0] as CatalogItem;
          setSelectedCatalogId(first.id);
          setProductName(first.title);
          setProductDesc(first.description ?? "");
          setPrice(first.defaultPrice);
        }
        if (data.tenants?.length && !selectedTenantId) {
          setSelectedTenantId(data.tenants[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCatalogId, selectedTenantId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredTenants = useMemo(() => {
    const q = storeSearch.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) =>
        t.storeCode.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q)
    );
  }, [tenants, storeSearch]);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) ?? filteredTenants[0] ?? null,
    [tenants, selectedTenantId, filteredTenants]
  );

  function selectCatalogItem(item: CatalogItem) {
    setSelectedCatalogId(item.id);
    setProductName(item.title);
    setProductDesc(item.description ?? "");
    setPrice(item.defaultPrice);
  }

  async function handleGlbUpload(file: File) {
    setUploadingGlb(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/super-admin/upload-3d", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message || "No se pudo subir el modelo 3D.");
        return;
      }
      setNewModelUrl(data.url);
    } finally {
      setUploadingGlb(false);
    }
  }

  async function handleCreateCatalogItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newModelUrl.trim()) return;
    setCreatingItem(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/super-admin/premium-3d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_item",
          title: newTitle.trim(),
          description: newDesc.trim() || undefined,
          modelUrl: newModelUrl.trim(),
          previewImageUrl: newPreviewUrl.trim() || undefined,
          defaultPrice: Number(newPrice) || 25,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message || "No se pudo guardar en el Almacén Premium.");
        return;
      }
      setNewTitle("");
      setNewDesc("");
      setNewModelUrl("");
      setNewPreviewUrl("");
      setFeedback("Modelo 3D agregado al Almacén Premium.");
      await loadData();
    } finally {
      setCreatingItem(false);
    }
  }

  async function handleAssignToStore(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTenant || !selectedCatalogId) return;
    setAssigning(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/super-admin/premium-3d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_to_store",
          storeIdentifier: selectedTenant.storeCode || selectedTenant.id,
          catalogItemId: selectedCatalogId,
          productName: productName.trim() || undefined,
          description: productDesc.trim() || undefined,
          price: Number(price) || 25,
          stock: Number(stock) || 0,
          categoryId: categoryId || null,
          newCategoryName: !categoryId && newCategoryName.trim() ? newCategoryName.trim() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message || "Error asignando producto 3D a la tienda.");
        return;
      }
      setNewCategoryName("");
      setFeedback(
        `¡Producto 3D añadido a "${selectedTenant.name}" (${selectedTenant.storeCode})! El dueño ya puede editar precio, variantes y categoría, pero el modelo 3D queda protegido.`
      );
      await loadData();
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Box className="h-6 w-6 text-amber-500" />
            Almacén Premium 3D
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Busca cualquier tienda por su ID único (ej. TUNA-XXXXXX), selecciona o sube un modelo
            3D y añádelo directo a su catálogo.
          </p>
        </div>
        <Link
          href="/tienda-3d"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Abrir vitrina demo /tienda-3d
        </Link>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando Almacén Premium 3D...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: 3D Vault + Upload new model */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  1. Modelos 3D disponibles en tu Almacén ({catalogItems.length})
                </CardTitle>
                <CardDescription>
                  Selecciona el producto 3D que quieres asignar a la tienda del cliente.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {catalogItems.map((item) => {
                  const selected = item.id === selectedCatalogId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectCatalogItem(item)}
                      className={`flex flex-col overflow-hidden rounded-xl border text-left transition ${
                        selected
                          ? "border-teal-700 bg-teal-50/70 ring-2 ring-teal-700"
                          : "border-slate-200 bg-white hover:border-slate-400"
                      }`}
                    >
                      <div className="relative h-32 w-full bg-slate-900">
                        {item.previewImageUrl ? (
                          <img
                            src={item.previewImageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-slate-400">
                            Modelo .GLB personalizado
                          </div>
                        )}
                        <Badge className="absolute top-2 right-2 bg-black/70 text-[10px] text-amber-300">
                          {item.isBuiltIn ? "3D Oficial" : "Subido"}
                        </Badge>
                      </div>
                      <div className="p-3">
                        <div className="line-clamp-1 text-sm font-bold text-slate-900">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-teal-700">
                          Sugerido: ${item.defaultPrice}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Upload className="h-4 w-4 text-teal-700" />
                  Subir nuevo modelo .GLB / .GLTF a tu Almacén
                </CardTitle>
                <CardDescription>
                  Guarda modelos personalizados para futuros clientes (máx. 25 MB).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateCatalogItem} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>Nombre del modelo 3D</Label>
                      <Input
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Ej. Bolso Cuero Premium 3D"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Precio sugerido (USD)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>Archivo .GLB / .GLTF o URL</Label>
                      <div className="flex gap-2">
                        <Input
                          value={newModelUrl}
                          onChange={(e) => setNewModelUrl(e.target.value)}
                          placeholder="/uploads/models-3d/..."
                          required
                        />
                        <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold hover:bg-slate-50">
                          {uploadingGlb ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          Subir
                          <input
                            type="file"
                            accept=".glb,.gltf"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleGlbUpload(f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Imagen de portada (opcional URL)</Label>
                      <Input
                        value={newPreviewUrl}
                        onChange={(e) => setNewPreviewUrl(e.target.value)}
                        placeholder="/models/previews/..."
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>Descripción</Label>
                    <Input
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="Descripción comercial del producto 3D"
                    />
                  </div>
                  <Button type="submit" disabled={creatingItem} variant="outline">
                    {creatingItem ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="mr-2 h-4 w-4" />
                    )}
                    Guardar en Almacén Premium
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Right: Store lookup by ID + Assign */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="border-amber-300/80">
              <CardHeader>
                <CardTitle className="text-base">
                  2. Buscar Tienda por ID y Añadir Producto 3D
                </CardTitle>
                <CardDescription>
                  Pega el ID que te envió el dueño (ej. <code>TUNA-A1B2C3</code>) o su nombre.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAssignToStore} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Buscar tienda (ID TUNA o nombre)</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={storeSearch}
                        onChange={(e) => setStoreSearch(e.target.value)}
                        placeholder="Ej. TUNA-8F3A12 o dulce-horno"
                        className="pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Tienda destino</Label>
                    <select
                      value={selectedTenant?.id || ""}
                      onChange={(e) => {
                        setSelectedTenantId(e.target.value);
                        setCategoryId("");
                      }}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {filteredTenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          [{t.storeCode}] {t.name} (/{t.slug})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTenant && (
                    <div className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2 text-xs">
                      <span>
                        ID Tienda: <strong className="font-mono">{selectedTenant.storeCode}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(selectedTenant.storeCode)}
                        className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                      >
                        <Copy className="h-3 w-3" /> Copiar
                      </button>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label>Nombre del producto en la tienda</Label>
                    <Input
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Descripción</Label>
                    <Textarea
                      rows={2}
                      value={productDesc}
                      onChange={(e) => setProductDesc(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Precio inicial</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Stock inicial</Label>
                      <Input
                        type="number"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {selectedTenant && (
                    <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                      <Label>Categoría en {selectedTenant.name}</Label>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      >
                        <option value="">-- Crear nueva categoría o dejar sin asignar --</option>
                        {selectedTenant.categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      {!categoryId && (
                        <Input
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="O escribe nombre de nueva categoría (ej. Destacados 3D)"
                        />
                      )}
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={assigning || !selectedTenant || !selectedCatalogId}
                    className="w-full bg-teal-700 py-5 font-bold text-white hover:bg-teal-800"
                  >
                    {assigning ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="mr-2 h-4 w-4" />
                    )}
                    Añadir producto 3D a esta tienda
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Últimos productos 3D asignados</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {assignedProducts.length === 0 ? (
                  <p className="text-slate-500">Aún no has asignado productos 3D a tiendas.</p>
                ) : (
                  assignedProducts.map((ap) => (
                    <div
                      key={ap.id}
                      className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold text-slate-900">{ap.name}</div>
                        <div className="text-slate-500">
                          {ap.tenant.name} ({ap.tenant.storeCode})
                          {ap.category ? ` · ${ap.category.name}` : ""}
                        </div>
                      </div>
                      <Link
                        href={`/${ap.tenant.slug}`}
                        target="_blank"
                        className="shrink-0 font-semibold text-teal-700 hover:underline"
                      >
                        Ver tienda →
                      </Link>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
