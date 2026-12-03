"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CustomerRow {
  id: string;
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
  const [name, setName] = useState("");
  const [idType, setIdType] = useState("CEDULA");
  const [idNumber, setIdNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/admin/${slug}/customers?${params.toString()}`);
    const data = await res.json();
    if (res.ok) setCustomers(data.customers ?? []);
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
        name,
        idType,
        idNumber: idNumber || null,
        phone: phone || null,
        address: address || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Error al guardar cliente.");
      return;
    }
    setName("");
    setIdNumber("");
    setPhone("");
    setAddress("");
    await load();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/admin/${slug}/customers/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agenda de Clientes (CRM)</h1>
          <p className="text-sm text-slate-600">
            Clientes registrados al procesar tickets o agregados manualmente.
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
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-5">
            <div className="space-y-1 sm:col-span-2">
              <Label>Nombre</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Tipo ID</Label>
              <select
                className="w-full rounded-md border bg-white px-2 py-2 text-sm"
                value={idType}
                onChange={(e) => setIdType(e.target.value)}
              >
                <option value="CEDULA">CEDULA (VE)</option>
                <option value="RIF">RIF (VE)</option>
                <option value="PASAPORTE">PASAPORTE (VE)</option>
                <option value="RFC">RFC (MX)</option>
                <option value="CURP">CURP (MX)</option>
                <option value="OTHER">OTHER (MX)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Número ID</Label>
              <Input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Teléfono</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1 sm:col-span-4">
              <Label>Dirección</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full bg-teal-700 hover:bg-teal-800">
                <Plus className="mr-1.5 h-4 w-4" />
                Agregar
              </Button>
            </div>
            {error && <p className="text-sm text-red-600 sm:col-span-5">{error}</p>}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="divide-y p-0">
          {customers.length === 0 ? (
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
                    {c.phone ?? "Sin teléfono"} · Pedidos: {c._count?.orders ?? 0}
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
