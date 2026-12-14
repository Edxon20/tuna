"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

interface CustomerRow {
  id: string;
  firstName: string | null;
  lastName: string | null;
  name: string;
  idType: string | null;
  idNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  _count?: { orders: number };
}

export default function AdminCustomersPage() {
  const { slug } = useParams<{ slug: string }>();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [q, setQ] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/${slug}/customers?${params.toString()}`);
      const data = await res.json();
      if (res.ok) setCustomers(data.customers ?? []);
    } finally {
      setLoading(false);
    }
  }, [slug, q]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch(`/api/admin/${slug}/customers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        idType: null,
        idNumber: idNumber.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Error al guardar cliente.");
      return;
    }
    setFirstName("");
    setLastName("");
    setIdNumber("");
    setPhone("");
    setAddress("");
    await load();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/${slug}/customers/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await load();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agenda de Clientes (CRM)</h1>
          <p className="text-sm text-slate-600">
            Registra clientes con su ID, nombre, apellido y teléfono para comprobantes y métricas.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar nombre, ID, tlf..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registrar cliente</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-6">
            <div className="space-y-1 sm:col-span-2">
              <Label>Nombre *</Label>
              <Input
                required
                placeholder="Ej. María"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Apellido *</Label>
              <Input
                required
                placeholder="Ej. López"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>ID (Cédula / RIF / RFC / CURP) *</Label>
              <Input
                required
                placeholder="Ej. V-12345678 o RFC"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Teléfono / WhatsApp</Label>
              <Input
                placeholder="+584141234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1 sm:col-span-3">
              <Label>Dirección (opcional · se recomienda Ciudad / Población)</Label>
              <Input
                placeholder="Ej. Maracaibo, Centro / Monterrey, NL (opcional)"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full bg-teal-700 text-white hover:bg-teal-800">
                <Plus className="mr-1.5 h-4 w-4" />
                Agregar
              </Button>
            </div>
            {error && <p className="text-sm text-red-600 sm:col-span-6">{error}</p>}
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
                  Tuno está cargando tu agenda de clientes...
                </span>
              </div>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-56" />
                  </div>
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              ))}
            </div>
          ) : customers.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No hay clientes registrados.
            </div>
          ) : (
            customers.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <div className="font-medium text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    {c.idNumber ? `${c.idType ?? "ID"}: ${c.idNumber} · ` : ""}
                    {c.phone ?? "Sin teléfono"}
                    {c.address ? ` · ${c.address}` : ""} · Pedidos: {c._count?.orders ?? 0}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-600"
                  onClick={() => setDeleteTarget(c)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`¿Eliminar cliente "${deleteTarget?.name ?? ""}"?`}
        description="Se eliminará de tu agenda CRM. Sus pedidos confirmados conservarán el historial."
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
