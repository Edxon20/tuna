"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/validation/slug";

interface TenantItem {
  id: string;
  slug: string;
  name: string;
  country: string;
  currency: string;
  status: "TRIAL" | "ACTIVE" | "SUSPENDED";
  _count: { orders: number; products: number };
  featureFlags: Array<{ moduleKey: string; enabled: boolean }>;
  theme?: {
    customDesignEnabled: boolean;
    customDesignId: string | null;
    templatePreset: string;
    layoutPreset: string;
  } | null;
  members?: Array<{
    user: { id: string; name: string; email: string };
  }>;
}

export default function SuperAdminTenantsPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [country, setCountry] = useState<"VE" | "MX">("VE");
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [rubro, setRubro] = useState("TIENDA_GENERAL");
  const [status, setNewStatus] = useState<"ACTIVE" | "TRIAL">("ACTIVE");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/super-admin/tenants");
    const data = await res.json();
    if (res.ok) setTenants(data.tenants ?? []);
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function setStatus(tenantId: string, status: "TRIAL" | "ACTIVE" | "SUSPENDED") {
    await fetch(`/api/super-admin/tenants/${tenantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  async function toggleFlag(tenantId: string, moduleKey: string, enabled: boolean) {
    await fetch(`/api/super-admin/tenants/${tenantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featureFlags: [{ moduleKey, enabled }] }),
    });
    await load();
  }

  async function toggleCustomDesign(tenantId: string, nextEnabled: boolean) {
    await fetch(`/api/super-admin/tenants/${tenantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customDesignEnabled: nextEnabled,
        customDesignId: nextEnabled ? "CUSTOM_VIP_V1" : null,
      }),
    });
    await load();
  }

  async function handleImpersonate(tenantId: string) {
    const res = await fetch("/api/super-admin/impersonate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetTenantId: tenantId, reason: "Soporte técnico Super Admin" }),
    });
    const data = await res.json();
    if (res.ok && data.redirectUrl) {
      router.push(data.redirectUrl);
      router.refresh();
    }
  }

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch("/api/super-admin/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName,
          email,
          password,
          storeName,
          slug: slug.trim().toLowerCase(),
          country,
          whatsappPhone,
          rubro,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data?.error?.message ?? "No se pudo crear la tienda.");
      } else {
        setOwnerName("");
        setEmail("");
        setPassword("");
        setStoreName("");
        setSlug("");
        setWhatsappPhone("");
        setShowNew(false);
        await load();
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestión de Tiendas</h1>
          <p className="text-sm text-slate-600">
            Activa, suspende, configura módulos por tienda o entra en soporte auditado.
          </p>
        </div>
        <Button
          onClick={() => setShowNew((v) => !v)}
          className="bg-teal-700 hover:bg-teal-800"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Crear tienda y cuenta
        </Button>
      </div>

      {showNew && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Crear cuenta de dueño y tienda directamente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateTenant} className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Nombre del dueño</Label>
                <Input required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Correo del dueño</Label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Contraseña inicial (min. 8)</Label>
                <Input
                  type="password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Nombre de tienda</Label>
                <Input
                  required
                  value={storeName}
                  onChange={(e) => {
                    setStoreName(e.target.value);
                    setSlug(slugify(e.target.value));
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label>Slug</Label>
                <Input
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                />
              </div>
              <div className="space-y-1">
                <Label>WhatsApp</Label>
                <Input
                  required
                  placeholder="+584141234567"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>País</Label>
                <select
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                  value={country}
                  onChange={(e) => setCountry(e.target.value as "VE" | "MX")}
                >
                  <option value="VE">Venezuela (USD + Bs.)</option>
                  <option value="MX">México (MXN)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Rubro</Label>
                <select
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                  value={rubro}
                  onChange={(e) => setRubro(e.target.value)}
                >
                  <option value="TIENDA_GENERAL">Tienda General</option>
                  <option value="REPOSTERIA">Repostería</option>
                  <option value="ROPA_MODA">Ropa y Moda</option>
                  <option value="DESDE_CERO">Desde cero</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Estado inicial</Label>
                <select
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                  value={status}
                  onChange={(e) => setNewStatus(e.target.value as "ACTIVE" | "TRIAL")}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="TRIAL">TRIAL (14 días)</option>
                </select>
              </div>
              {createError && (
                <p className="text-sm text-red-600 sm:col-span-3">{createError}</p>
              )}
              <div className="sm:col-span-3">
                <Button type="submit" disabled={creating} className="bg-teal-700 hover:bg-teal-800">
                  {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Crear tienda y cuenta
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {tenants.map((t) => (
          <Card key={t.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {t.name}
                    <Badge
                      variant={
                        t.status === "ACTIVE"
                          ? "default"
                          : t.status === "SUSPENDED"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {t.status}
                    </Badge>
                  </CardTitle>
                  <div className="text-xs text-slate-500">
                    /{t.slug} · {t.country} ({t.currency}) · {t._count.products} productos ·{" "}
                    {t._count.orders} pedidos
                  </div>
                  {t.members?.[0]?.user && (
                    <div className="mt-1 font-mono text-[11px] text-slate-500">
                      Dueño: {t.members[0].user.name} ({t.members[0].user.email}) · ID:{" "}
                      {t.members[0].user.id}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setStatus(t.id, "ACTIVE")}
                  >
                    Activar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setStatus(t.id, "TRIAL")}
                  >
                    Trial
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setStatus(t.id, "SUSPENDED")}
                  >
                    Suspender
                  </Button>
                  <Button
                    size="sm"
                    variant={t.theme?.customDesignEnabled ? "default" : "outline"}
                    onClick={() =>
                      toggleCustomDesign(t.id, !Boolean(t.theme?.customDesignEnabled))
                    }
                  >
                    {t.theme?.customDesignEnabled
                      ? "Diseño a Medida: ON"
                      : "Desbloquear Diseño a Medida"}
                  </Button>
                  <Button
                    size="sm"
                    className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                    onClick={() => handleImpersonate(t.id)}
                  >
                    <UserCheck className="mr-1.5 h-4 w-4" />
                    Soporte
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {t.featureFlags.map((flag) => (
                  <button
                    key={flag.moduleKey}
                    type="button"
                    onClick={() => toggleFlag(t.id, flag.moduleKey, !flag.enabled)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      flag.enabled
                        ? "border-teal-700 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-slate-100 text-slate-500 line-through"
                    }`}
                  >
                    {flag.moduleKey}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
