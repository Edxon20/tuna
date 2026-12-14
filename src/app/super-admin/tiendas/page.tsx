"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Plus, Send, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { TunoAnimated } from "@/components/ui/tuno-animated";
import { slugify } from "@/lib/validation/slug";

interface TenantItem {
  id: string;
  storeCode?: string;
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
    customDesignConfig?: {
      designName?: string;
      badgeText?: string;
      bannerMessage?: string;
      heroTitle?: string;
      heroSubtitle?: string;
      primaryColor?: string;
      secondaryColor?: string;
      accentColor?: string;
      customCss?: string;
    } | null;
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
  const [msgTarget, setMsgTarget] = useState<{ id: string; name: string } | null>(null);
  const [msgText, setMsgText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgFeedback, setMsgFeedback] = useState<string | null>(null);
  const [designTarget, setDesignTarget] = useState<TenantItem | null>(null);
  const [designName, setDesignName] = useState("");
  const [designBadge, setDesignBadge] = useState("Diseño Exclusivo");
  const [designBannerMsg, setDesignBannerMsg] = useState("");
  const [designHeroTitle, setDesignHeroTitle] = useState("");
  const [designHeroSubtitle, setDesignHeroSubtitle] = useState("");
  const [designPrimary, setDesignPrimary] = useState("#0F766E");
  const [designSecondary, setDesignSecondary] = useState("#115E59");
  const [designAccent, setDesignAccent] = useState("#F59E0B");
  const [designCss, setDesignCss] = useState("");
  const [savingDesign, setSavingDesign] = useState(false);

  function openDesignModal(t: TenantItem) {
    const cfg = t.theme?.customDesignConfig;
    setDesignTarget(t);
    setDesignName(cfg?.designName ?? t.theme?.customDesignId ?? `VIP-${t.slug.toUpperCase()}`);
    setDesignBadge(cfg?.badgeText ?? "Diseño Exclusivo");
    setDesignBannerMsg(cfg?.bannerMessage ?? "");
    setDesignHeroTitle(cfg?.heroTitle ?? t.name);
    setDesignHeroSubtitle(cfg?.heroSubtitle ?? "");
    setDesignPrimary(cfg?.primaryColor ?? "#0F766E");
    setDesignSecondary(cfg?.secondaryColor ?? "#115E59");
    setDesignAccent(cfg?.accentColor ?? "#F59E0B");
    setDesignCss(cfg?.customCss ?? "");
  }

  async function handleAssignDesign(e: React.FormEvent) {
    e.preventDefault();
    if (!designTarget) return;
    setSavingDesign(true);
    try {
      const res = await fetch(`/api/super-admin/tenants/${designTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customDesignEnabled: true,
          customDesignId: designName.trim() || "DISENO-VIP",
          customDesignConfig: {
            designName: designName.trim() || "Diseño Exclusivo",
            badgeText: designBadge.trim() || "Diseño Exclusivo",
            bannerMessage: designBannerMsg.trim() || undefined,
            heroTitle: designHeroTitle.trim() || undefined,
            heroSubtitle: designHeroSubtitle.trim() || undefined,
            primaryColor: designPrimary,
            secondaryColor: designSecondary,
            accentColor: designAccent,
            customCss: designCss.trim() || undefined,
          },
        }),
      });
      if (res.ok) {
        setDesignTarget(null);
        await load();
      }
    } finally {
      setSavingDesign(false);
    }
  }

  async function handleSendAlert(e: React.FormEvent) {
    e.preventDefault();
    if (!msgTarget || !msgText.trim()) return;
    setSendingMsg(true);
    setMsgFeedback(null);
    try {
      const res = await fetch("/api/super-admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: msgTarget.id,
          message: msgText,
        }),
      });
      if (res.ok) {
        setMsgText("");
        setMsgFeedback("Mensaje enviado al panel de la tienda.");
        setTimeout(() => {
          setMsgTarget(null);
          setMsgFeedback(null);
        }, 1200);
      }
    } finally {
      setSendingMsg(false);
    }
  }
  const [createError, setCreateError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/tenants");
      const data = await res.json();
      if (res.ok) setTenants(data.tenants ?? []);
    } finally {
      setLoading(false);
    }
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
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setMsgTarget({ id: "ALL", name: "Todas las tiendas" });
              setMsgFeedback(null);
            }}
          >
            <MessageSquare className="mr-1.5 h-4 w-4" />
            Aviso global
          </Button>
          <Button
            onClick={() => setShowNew((v) => !v)}
            className="bg-teal-700 text-white hover:bg-teal-800"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Crear tienda y cuenta
          </Button>
        </div>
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
        {loading ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-teal-600/20 bg-teal-50/50 px-4 py-2.5 dark:border-teal-800/50 dark:bg-teal-950/20">
              <TunoAnimated mode="loading" size="sm" />
              <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
                Tuno está cargando las tiendas...
              </span>
            </div>
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-3.5 w-64" />
                    </div>
                    <div className="flex gap-2">
                      <Skeleton className="h-8 w-20 rounded-md" />
                      <Skeleton className="h-8 w-24 rounded-md" />
                      <Skeleton className="h-8 w-24 rounded-md" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-6 w-28 rounded-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
        tenants.map((t) => (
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
                    className={
                      t.theme?.customDesignEnabled
                        ? "bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
                        : "border-amber-400 text-amber-700 hover:bg-amber-50 dark:text-amber-300"
                    }
                    onClick={() => openDesignModal(t)}
                  >
                    {t.theme?.customDesignEnabled
                      ? "Plantilla a Medida: ON"
                      : "Asignar Plantilla a Medida"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setMsgTarget({ id: t.id, name: t.name });
                      setMsgFeedback(null);
                    }}
                  >
                    <MessageSquare className="mr-1.5 h-4 w-4" />
                    Mensaje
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
        ))
        )}
      </div>

      <Dialog open={Boolean(designTarget)} onOpenChange={(o) => !o && setDesignTarget(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Asignar Plantilla a la Medida · {designTarget?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAssignDesign} className="space-y-3 text-sm">
            <div className="rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
              Al asignar, la tienda recibirá un aviso automático y podrá activarla con 1 clic desde Apariencia.
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Nombre del diseño</Label>
                <Input value={designName} onChange={(e) => setDesignName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Etiqueta superior</Label>
                <Input value={designBadge} onChange={(e) => setDesignBadge(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Franja de anuncio superior (opcional)</Label>
              <Input
                placeholder="Ej. Envío gratis hoy en toda Caracas"
                value={designBannerMsg}
                onChange={(e) => setDesignBannerMsg(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Título principal del diseño</Label>
              <Input value={designHeroTitle} onChange={(e) => setDesignHeroTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Subtítulo / Mensaje</Label>
              <Textarea
                rows={2}
                value={designHeroSubtitle}
                onChange={(e) => setDesignHeroSubtitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Primario</Label>
                <Input
                  type="color"
                  value={designPrimary}
                  onChange={(e) => setDesignPrimary(e.target.value)}
                  className="h-9 p-1"
                />
              </div>
              <div className="space-y-1">
                <Label>Secundario</Label>
                <Input
                  type="color"
                  value={designSecondary}
                  onChange={(e) => setDesignSecondary(e.target.value)}
                  className="h-9 p-1"
                />
              </div>
              <div className="space-y-1">
                <Label>Acento</Label>
                <Input
                  type="color"
                  value={designAccent}
                  onChange={(e) => setDesignAccent(e.target.value)}
                  className="h-9 p-1"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>CSS personalizado (opcional)</Label>
              <Textarea
                rows={3}
                placeholder=".tuna-storefront h1 { letter-spacing: -0.04em; }"
                value={designCss}
                onChange={(e) => setDesignCss(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {designTarget?.theme?.customDesignEnabled && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    if (!designTarget) return;
                    await toggleCustomDesign(designTarget.id, false);
                    setDesignTarget(null);
                  }}
                >
                  Deshabilitar
                </Button>
              )}
              <Button
                type="submit"
                disabled={savingDesign}
                className="ml-auto bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
              >
                {savingDesign && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Asignar a la tienda
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(msgTarget)} onOpenChange={(o) => !o && setMsgTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar mensaje a {msgTarget?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSendAlert} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Mensaje o alerta del sistema</Label>
              <Textarea
                required
                rows={4}
                placeholder="Ej. Hemos actualizado la plataforma o tu tienda requiere revisar..."
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
              />
            </div>
            {msgFeedback && <p className="text-sm font-medium text-teal-700">{msgFeedback}</p>}
            <Button
              type="submit"
              disabled={sendingMsg}
              className="w-full bg-teal-700 text-white hover:bg-teal-800"
            >
              {sendingMsg ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Enviar mensaje
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
