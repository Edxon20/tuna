"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  _count?: { products: number };
}

export default function AdminCategoriesPage() {
  const { slug } = useParams<{ slug: string }>();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/${slug}/categories`);
    const data = await res.json();
    if (res.ok) setCategories(data.categories ?? []);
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
      body: JSON.stringify({ name, sortOrder: Number(sortOrder || 0) }),
    });
    if (res.ok) {
      setName("");
      setSortOrder("0");
      await load();
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/admin/${slug}/categories/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Categorías y Orden</h1>
        <p className="text-sm text-slate-600">
          Define tus categorías y su orden de aparición en la tienda pública.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Agregar categoría</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 space-y-1.5">
              <Label>Nombre</Label>
              <Input
                required
                placeholder="Ej. Bebidas frías"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="w-28 space-y-1.5">
              <Label>Orden</Label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
            <Button type="submit" className="bg-teal-700 hover:bg-teal-800">
              <Plus className="mr-1.5 h-4 w-4" />
              Crear
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="divide-y p-0">
          {categories.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No hay categorías creadas.
            </div>
          ) : (
            categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <div className="font-medium text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    /{c.slug} · Orden: {c.sortOrder} · Productos: {c._count?.products ?? 0}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-600"
                  onClick={() => handleDelete(c.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
