"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Check, Crown, Image as ImageIcon, LayoutGrid, Loader2, Lock, Mail, MessageCircle, Palette, Save, Share2, Sparkles, Store, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { TunoAnimated } from "@/components/ui/tuno-animated";

const TEMPLATES = [
  {
    id: "BODEGA",
    name: "Bodega / Tienda General",
    desc: "Alta densidad, lectura rápida de precios y categorías prácticas.",
    primary: "#0F766E",
    secondary: "#115E59",
    accent: "#F59E0B",
    bg: "#FFFFFF",
  },
  {
    id: "PASTELERIA",
    name: "Pastelería y Tortas",
    desc: "Estética cálida artesanal, bordes suaves y protagonismo a las fotos.",
    primary: "#9D174D",
    secondary: "#831843",
    accent: "#FBBF24",
    bg: "#FFFBF7",
  },
  {
    id: "ROPA",
    name: "Ropa y Moda",
    desc: "Estilo boutique editorial en alto contraste con tarjetas estilizadas.",
    primary: "#18181B",
    secondary: "#27272A",
    accent: "#E11D48",
    bg: "#FFFFFF",
  },
  {
    id: "DELIVERY",
    name: "Comida Rápida / Delivery",
    desc: "Enfoque de impulso para armar el pedido en 15 segundos.",
    primary: "#EA580C",
    secondary: "#C2410C",
    accent: "#FACC15",
    bg: "#FFFDF9",
  },
  {
    id: "MERCADO",
    name: "Mercado Fresco",
    desc: "Tonos naturales y limpios ideales para frutas, carnes o abastos.",
    primary: "#15803D",
    secondary: "#166534",
    accent: "#F59E0B",
    bg: "#F8FAF8",
  },
  {
    id: "MINIMAL",
    name: "Minimal Studio",
    desc: "Estilo limpio tipo Apple para cosmética, regalos o electrónica.",
    primary: "#0369A1",
    secondary: "#075985",
    accent: "#14B8A6",
    bg: "#FFFFFF",
  },
] as const;

const LAYOUTS = [
  {
    id: "COMPACT_MOBILE",
    name: "Diseño 1 · Vitrina Marketing (Conversión)",
    desc: "Portada promocional de alto impacto, destacados en grande, bloques de marca y llamado a la acción móvil.",
  },
  {
    id: "VISUAL_CATEGORIES",
    name: "Diseño 2 · Portada Visual (Marketplace)",
    desc: "Banner principal + tarjetas visuales de categorías + catálogo en cuadrícula adaptable a móvil.",
  },
  {
    id: "HERO_TAGS",
    name: "Diseño 3 · Boutique Editorial (Galería)",
    desc: "Cabecera limpia y elegante enfocada en fotografía grande, filtros minimalistas y tarjetas tipo boutique.",
  },
] as const;

const COLOR_SUGGESTIONS_BY_RUBRO: Record<
  string,
  Array<{ name: string; primary: string; secondary: string; accent: string }>
> = {
  PASTELERIA: [
    { name: "Frambuesa & Vainilla", primary: "#9D174D", secondary: "#831843", accent: "#FBBF24" },
    { name: "Chocolate & Caramelo", primary: "#78350F", secondary: "#451A03", accent: "#F59E0B" },
    { name: "Lavanda & Crema", primary: "#6D28D9", secondary: "#4C1D95", accent: "#F472B6" },
    { name: "Pistacho & Dorado", primary: "#15803D", secondary: "#166534", accent: "#FACC15" },
  ],
  BODEGA: [
    { name: "Verde TUNA Clásico", primary: "#0F766E", secondary: "#115E59", accent: "#F59E0B" },
    { name: "Azul Confianza", primary: "#1D4ED8", secondary: "#1E3A8A", accent: "#FBBF24" },
    { name: "Terracota & Miel", primary: "#C2410C", secondary: "#9A3412", accent: "#FACC15" },
    { name: "Grafito & Esmeralda", primary: "#1E293B", secondary: "#0F172A", accent: "#10B981" },
  ],
  ROPA: [
    { name: "Noir & Carmesí", primary: "#18181B", secondary: "#27272A", accent: "#E11D48" },
    { name: "Camel & Espresso", primary: "#78350F", secondary: "#451A03", accent: "#D97706" },
    { name: "Índigo Editorial", primary: "#312E81", secondary: "#1E1B4B", accent: "#38BDF8" },
    { name: "Oliva & Arena", primary: "#3F6212", secondary: "#365314", accent: "#F59E0B" },
  ],
  DELIVERY: [
    { name: "Naranja Impulso", primary: "#EA580C", secondary: "#C2410C", accent: "#FACC15" },
    { name: "Rojo Parrilla", primary: "#DC2626", secondary: "#991B1B", accent: "#FBBF24" },
    { name: "Mostaza & Carbón", primary: "#18181B", secondary: "#09090B", accent: "#F59E0B" },
    { name: "Verde Express", primary: "#059669", secondary: "#065F46", accent: "#FDE047" },
  ],
  MERCADO: [
    { name: "Huerta Fresca", primary: "#15803D", secondary: "#166534", accent: "#F59E0B" },
    { name: "Lima & Cítrico", primary: "#4D7C0F", secondary: "#3F6212", accent: "#FB923C" },
    { name: "Océano & Sal", primary: "#0E7490", secondary: "#155E75", accent: "#FBBF24" },
    { name: "Orgánico Tierra", primary: "#854D0E", secondary: "#713F12", accent: "#22C55E" },
  ],
  MINIMAL: [
    { name: "Azul Studio", primary: "#0369A1", secondary: "#075985", accent: "#14B8A6" },
    { name: "Pizarra Minimal", primary: "#0F172A", secondary: "#1E293B", accent: "#38BDF8" },
    { name: "Salvia Suave", primary: "#0F766E", secondary: "#134E4A", accent: "#A7F3D0" },
    { name: "Ciruela & Oro", primary: "#581C87", secondary: "#3B0764", accent: "#FBBF24" },
  ],
};

export default function AdminThemePage() {
  const { slug } = useParams<{ slug: string }>();
  const [templatePreset, setTemplatePreset] = useState("BODEGA");
  const [paletteRubro, setPaletteRubro] = useState("BODEGA");
  const [layoutPreset, setLayoutPreset] = useState("VISUAL_CATEGORIES");
  const [pickerOpen, setPickerOpen] = useState(false);

  const [primaryColor, setPrimaryColor] = useState("#0F766E");
  const [secondaryColor, setSecondaryColor] = useState("#115E59");
  const [accentColor, setAccentColor] = useState("#F59E0B");
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [heroCtaText, setHeroCtaText] = useState("Ver catálogo");
  const [contactAddress, setContactAddress] = useState("");
  const [logoAssetId, setLogoAssetId] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [heroBannerAssetId, setHeroBannerAssetId] = useState<string | null>(null);
  const [heroBannerUrl, setHeroBannerUrl] = useState<string | null>(null);
  const [uploadingAsset, setUploadingAsset] = useState<"logo" | "banner" | null>(null);

  const [instagramHandle, setInstagramHandle] = useState("");
  const [showInstagram, setShowInstagram] = useState(false);
  const [tiktokHandle, setTiktokHandle] = useState("");
  const [showTiktok, setShowTiktok] = useState(false);
  const [whatsappContact, setWhatsappContact] = useState("");
  const [showWhatsapp, setShowWhatsapp] = useState(true);
  const [youtubeHandle, setYoutubeHandle] = useState("");
  const [showYoutube, setShowYoutube] = useState(false);
  const [twitchHandle, setTwitchHandle] = useState("");
  const [showTwitch, setShowTwitch] = useState(false);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [customDesignEnabled, setCustomDesignEnabled] = useState(false);
  const [customDesignId, setCustomDesignId] = useState<string | null>(null);
  const [customDesignConfig, setCustomDesignConfig] = useState<{
    designName?: string;
    badgeText?: string;
    bannerMessage?: string;
    heroTitle?: string;
    heroSubtitle?: string;
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
  } | null>(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [applyingCustom, setApplyingCustom] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/${slug}/theme`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.theme) {
          setCustomDesignEnabled(Boolean(d.theme.customDesignEnabled));
          setCustomDesignId(d.theme.customDesignId ?? null);
          setCustomDesignConfig(d.theme.customDesignConfig ?? null);
          setTemplatePreset(d.theme.templatePreset ?? "BODEGA");
          setPaletteRubro(d.theme.templatePreset ?? "BODEGA");
          setLayoutPreset(d.theme.layoutPreset ?? "VISUAL_CATEGORIES");
          setPrimaryColor(d.theme.primaryColor ?? "#0F766E");
          setSecondaryColor(d.theme.secondaryColor ?? "#115E59");
          setAccentColor(d.theme.accentColor ?? "#F59E0B");
          setHeroTitle(d.theme.heroTitle ?? "");
          setHeroSubtitle(d.theme.heroSubtitle ?? "");
          setHeroCtaText(d.theme.heroCtaText ?? "Ver catálogo");
          setContactAddress(d.theme.contactAddress ?? "");
          setLogoAssetId(d.theme.logoAssetId ?? null);
          setLogoUrl(d.theme.logoUrl ?? null);
          setHeroBannerAssetId(d.theme.heroBannerAssetId ?? null);
          setHeroBannerUrl(d.theme.heroBannerUrl ?? null);
          setInstagramHandle(d.theme.instagramHandle ?? "");
          setShowInstagram(Boolean(d.theme.showInstagram));
          setTiktokHandle(d.theme.tiktokHandle ?? "");
          setShowTiktok(Boolean(d.theme.showTiktok));
          setWhatsappContact(d.theme.whatsappContact ?? "");
          setShowWhatsapp(d.theme.showWhatsapp !== false);
          setYoutubeHandle(d.theme.youtubeHandle ?? "");
          setShowYoutube(Boolean(d.theme.showYoutube));
          setTwitchHandle(d.theme.twitchHandle ?? "");
          setShowTwitch(Boolean(d.theme.showTwitch));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  function selectTemplate(tpl: (typeof TEMPLATES)[number]) {
    setTemplatePreset(tpl.id);
    setPaletteRubro(tpl.id);
    setPrimaryColor(tpl.primary);
    setSecondaryColor(tpl.secondary);
    setAccentColor(tpl.accent);
    setPickerOpen(false);
  }

  async function handleUploadBrandAsset(file: File, kind: "logo" | "banner") {
    setUploadingAsset(kind);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const uploadRes = await fetch(`/api/admin/${slug}/media`, {
        method: "POST",
        body: fd,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData?.asset?.id) {
        setMsg(uploadData?.error?.message ?? "No se pudo subir la imagen.");
        return;
      }
      const asset = uploadData.asset as { id: string; thumbUrl: string; fullUrl: string };
      const patchBody =
        kind === "logo" ? { logoAssetId: asset.id } : { heroBannerAssetId: asset.id };
      const saveRes = await fetch(`/api/admin/${slug}/theme`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody),
      });
      if (saveRes.ok) {
        if (kind === "logo") {
          setLogoAssetId(asset.id);
          setLogoUrl(asset.thumbUrl);
          setMsg("Logo actualizado en tu tienda.");
        } else {
          setHeroBannerAssetId(asset.id);
          setHeroBannerUrl(asset.fullUrl);
          setMsg("Banner principal actualizado en tu tienda.");
        }
      } else {
        setMsg("Se subió la imagen pero no se pudo asignar al tema.");
      }
    } finally {
      setUploadingAsset(null);
    }
  }

  async function handleRemoveBrandAsset(kind: "logo" | "banner") {
    setUploadingAsset(kind);
    setMsg(null);
    try {
      const patchBody = kind === "logo" ? { logoAssetId: null } : { heroBannerAssetId: null };
      const res = await fetch(`/api/admin/${slug}/theme`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody),
      });
      if (res.ok) {
        if (kind === "logo") {
          setLogoAssetId(null);
          setLogoUrl(null);
        } else {
          setHeroBannerAssetId(null);
          setHeroBannerUrl(null);
        }
        setMsg(kind === "logo" ? "Logo eliminado." : "Banner eliminado.");
      }
    } finally {
      setUploadingAsset(null);
    }
  }

  async function handleApplyCustomDesign() {
    setApplyingCustom(true);
    setMsg(null);
    try {
      const nextPrimary = customDesignConfig?.primaryColor || primaryColor;
      const nextSecondary = customDesignConfig?.secondaryColor || secondaryColor;
      const nextAccent = customDesignConfig?.accentColor || accentColor;
      const nextTitle = customDesignConfig?.heroTitle || heroTitle;
      const nextSubtitle = customDesignConfig?.heroSubtitle || heroSubtitle;

      const res = await fetch(`/api/admin/${slug}/theme`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          layoutPreset: "CUSTOM_DESIGN",
          primaryColor: nextPrimary,
          secondaryColor: nextSecondary,
          accentColor: nextAccent,
          heroTitle: nextTitle || null,
          heroSubtitle: nextSubtitle || null,
        }),
      });
      if (res.ok) {
        setLayoutPreset("CUSTOM_DESIGN");
        setPrimaryColor(nextPrimary);
        setSecondaryColor(nextSecondary);
        setAccentColor(nextAccent);
        if (nextTitle) setHeroTitle(nextTitle);
        if (nextSubtitle) setHeroSubtitle(nextSubtitle);
        setMsg("¡Plantilla a la medida aplicada en tu tienda!");
      } else {
        const errData = await res.json().catch(() => null);
        setMsg(errData?.error?.message ?? "No se pudo aplicar la plantilla a la medida.");
      }
    } finally {
      setApplyingCustom(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/${slug}/theme`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templatePreset,
          layoutPreset,
          primaryColor,
          secondaryColor,
          accentColor,
          heroTitle: heroTitle || null,
          heroSubtitle: heroSubtitle || null,
          heroCtaText: heroCtaText || null,
          contactAddress: contactAddress || null,
          logoAssetId,
          heroBannerAssetId,
          instagramHandle: instagramHandle || null,
          showInstagram,
          tiktokHandle: tiktokHandle || null,
          showTiktok,
          whatsappContact: whatsappContact || null,
          showWhatsapp,
          youtubeHandle: youtubeHandle || null,
          showYoutube,
          twitchHandle: twitchHandle || null,
          showTwitch,
        }),
      });
      if (res.ok) {
        setMsg("Apariencia actualizada en tu tienda.");
      } else {
        const errData = await res.json().catch(() => null);
        setMsg(errData?.error?.message ?? "No se pudo guardar.");
      }
    } finally {
      setSaving(false);
    }
  }

  const activeTemplate = TEMPLATES.find((t) => t.id === templatePreset) ?? TEMPLATES[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Apariencia y Plantillas</h1>
          <p className="text-sm text-slate-600">
            Elige una de nuestras 6 plantillas, su distribución y personaliza tus colores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {customDesignEnabled ? (
            <Button
              type="button"
              disabled={applyingCustom}
              onClick={() => void handleApplyCustomDesign()}
              className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 font-bold text-slate-950 shadow-md hover:from-amber-300 hover:to-amber-400"
            >
              {applyingCustom ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Crown className="mr-1.5 h-4 w-4" />
              )}
              {layoutPreset === "CUSTOM_DESIGN"
                ? "Plantilla a la medida · Aplicar cambio"
                : "Aplicar cambio (A la medida)"}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 font-bold text-slate-950 shadow-md hover:from-amber-300 hover:to-amber-400"
            >
              <Lock className="mr-1.5 h-4 w-4" />
              Plantilla a la medida
            </Button>
          )}
          <Button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="bg-teal-700 text-white hover:bg-teal-800"
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            Selección de Apariencia
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3 rounded-xl border border-teal-600/20 bg-teal-50/50 px-4 py-2.5 dark:border-teal-800/50 dark:bg-teal-950/20">
            <TunoAnimated mode="loading" size="sm" />
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Tuno está cargando la apariencia de tu tienda...
            </span>
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Card>
                <CardHeader className="space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-72 max-w-full" />
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-28 w-full rounded-xl" />
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-56" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            </div>
            <div className="space-y-4 lg:col-span-5">
              <Card>
                <CardHeader className="space-y-2">
                  <Skeleton className="h-5 w-52" />
                  <Skeleton className="h-4 w-64" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </CardContent>
              </Card>
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
          </div>
        </div>
      ) : (
      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card id="logo">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Store className="h-4 w-4 text-teal-700" />
                Logo y Banner de tu Tienda
              </CardTitle>
              <CardDescription>
                Sube tu logo para que aparezca en el encabezado de tu tienda y en tus comprobantes.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logo de la tienda"
                      className="h-14 w-14 rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-900">
                      <Store className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">Logo de la tienda</p>
                    <p className="text-xs text-slate-500">
                      {logoUrl ? "Activo en tu tienda" : "Sube tu logo cuadrado"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800">
                    {uploadingAsset === "logo" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {logoUrl ? "Cambiar logo" : "Subir logo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingAsset !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadBrandAsset(file, "logo");
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {logoUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={uploadingAsset !== null}
                      onClick={() => void handleRemoveBrandAsset("logo")}
                      className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  {heroBannerUrl ? (
                    <img
                      src={heroBannerUrl}
                      alt="Banner principal"
                      className="h-14 w-20 rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-900">
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">Banner portada</p>
                    <p className="text-xs text-slate-500">
                      {heroBannerUrl ? "Imagen de fondo activa" : "Opcional (16:9)"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                    {uploadingAsset === "banner" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {heroBannerUrl ? "Cambiar" : "Subir banner"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingAsset !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadBrandAsset(file, "banner");
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {heroBannerUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={uploadingAsset !== null}
                      onClick={() => void handleRemoveBrandAsset("banner")}
                      className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="h-4 w-4 text-teal-700" />
                Plantilla y Colores
              </CardTitle>
              <CardDescription>
                Plantilla actual: <strong>{activeTemplate.name}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Color Primario</Label>
                  <Input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-10 p-1"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Color Secundario</Label>
                  <Input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="h-10 p-1"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Color Acento</Label>
                  <Input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-10 p-1"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                    Paletas sugeridas por negocio
                  </p>
                  <span className="text-[11px] text-slate-500">Toca una para aplicar</span>
                </div>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {TEMPLATES.map((t) => (
                    <button
                      key={`pal-tab-${t.id}`}
                      type="button"
                      onClick={() => setPaletteRubro(t.id)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        paletteRubro === t.id
                          ? "bg-teal-700 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {t.id === "PASTELERIA" ? "Postres / Pastelería" : t.name.split(" / ")[0]}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(COLOR_SUGGESTIONS_BY_RUBRO[paletteRubro] ?? COLOR_SUGGESTIONS_BY_RUBRO.BODEGA).map(
                    (pal) => (
                      <button
                        key={pal.name}
                        type="button"
                        onClick={() => {
                          setPrimaryColor(pal.primary);
                          setSecondaryColor(pal.secondary);
                          setAccentColor(pal.accent);
                        }}
                        className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-2 text-left transition hover:border-teal-600 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: pal.primary }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: pal.secondary }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: pal.accent }}
                          />
                        </div>
                        <span className="line-clamp-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                          {pal.name}
                        </span>
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Título principal (Banner / Bienvenida)</Label>
                <Input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Mensaje de bienvenida</Label>
                <Textarea
                  rows={2}
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Texto del botón</Label>
                  <Input value={heroCtaText} onChange={(e) => setHeroCtaText(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Dirección física</Label>
                  <Input
                    value={contactAddress}
                    onChange={(e) => setContactAddress(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Share2 className="h-4 w-4 text-teal-700" />
                Redes Sociales y Canales
              </CardTitle>
              <CardDescription>
                Activa las redes que quieras mostrar en tu tienda; saldrán con su logo oficial al lado.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  key: "tiktok",
                  label: "TikTok",
                  placeholder: "@mitienda o https://tiktok.com/@mitienda",
                  enabled: showTiktok,
                  setEnabled: setShowTiktok,
                  value: tiktokHandle,
                  setValue: setTiktokHandle,
                },
                {
                  key: "instagram",
                  label: "Instagram",
                  placeholder: "@mitienda o https://instagram.com/mitienda",
                  enabled: showInstagram,
                  setEnabled: setShowInstagram,
                  value: instagramHandle,
                  setValue: setInstagramHandle,
                },
                {
                  key: "whatsapp",
                  label: "WhatsApp",
                  placeholder: "+584121234567 (si lo dejas vacío usa el principal)",
                  enabled: showWhatsapp,
                  setEnabled: setShowWhatsapp,
                  value: whatsappContact,
                  setValue: setWhatsappContact,
                },
                {
                  key: "youtube",
                  label: "YouTube",
                  placeholder: "@micanal o https://youtube.com/@micanal",
                  enabled: showYoutube,
                  setEnabled: setShowYoutube,
                  value: youtubeHandle,
                  setValue: setYoutubeHandle,
                },
                {
                  key: "twitch",
                  label: "Twitch",
                  placeholder: "micanal o https://twitch.tv/micanal",
                  enabled: showTwitch,
                  setEnabled: setShowTwitch,
                  value: twitchHandle,
                  setValue: setTwitchHandle,
                },
              ].map((social) => (
                <div
                  key={social.key}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-900 sm:w-36">
                    <input
                      type="checkbox"
                      checked={social.enabled}
                      onChange={(e) => social.setEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                    />
                    <span>{social.label}</span>
                  </label>
                  <Input
                    value={social.value}
                    onChange={(e) => social.setValue(e.target.value)}
                    placeholder={social.placeholder}
                    className="sm:flex-1"
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <LayoutGrid className="h-4 w-4 text-teal-700" />
                3 Diseños de Tienda (Adaptados a Móvil)
              </CardTitle>
              <CardDescription>
                Todas conservan arriba la barra de navegación con buscador y carrito.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {LAYOUTS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLayoutPreset(l.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    layoutPreset === l.id
                      ? "border-teal-700 bg-teal-50 ring-1 ring-teal-700"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{l.name}</span>
                    {layoutPreset === l.id && <Check className="h-4 w-4 text-teal-700" />}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          {msg && <p className="text-sm font-medium text-teal-700">{msg}</p>}

          <Button
            type="submit"
            disabled={saving}
            className="w-full bg-teal-700 py-5 text-white hover:bg-teal-800"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Guardar apariencia
          </Button>
        </div>
      </form>
      )}

      <Dialog open={customModalOpen} onOpenChange={setCustomModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-500" />
              Plantilla a la medida
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              ¿Quieres un diseño exclusivo hecho a la medida para tu tienda (por ejemplo, una vitrina con productos interactivos en 3D 360°)? Comunícate directamente con <strong>Tuno</strong> para diseñarlo. Cuando quede listo, este botón cambiará a <strong>Aplicar cambio</strong>.
            </p>
            <a
              href="/tienda-3d"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-amber-400/60 bg-amber-50/80 px-4 py-3 text-xs font-bold text-amber-950 transition hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span>✨ Ver ejemplo real: Bodega 3D Interactiva (360°)</span>
              <span className="underline">Abrir demo →</span>
            </a>
            <div className="grid gap-2 sm:grid-cols-2">
              <a
                href={`https://wa.me/${(process.env.NEXT_PUBLIC_TUNO_WHATSAPP || "584120000000").replace(/\D/g, "")}?text=${encodeURIComponent(
                  `¡Hola Tuno! Quiero solicitar una Plantilla a la Medida para mi tienda "${slug}".`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp directo
              </a>
              <a
                href={`mailto:${process.env.NEXT_PUBLIC_TUNO_EMAIL || "soporte@tuna.app"}?subject=${encodeURIComponent(
                  `Plantilla a la Medida - ${slug}`
                )}&body=${encodeURIComponent(
                  `Hola Tuno,\n\nQuiero solicitar una plantilla a la medida para mi tienda "${slug}".`
                )}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Mail className="h-4 w-4" />
                Enviar Correo
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Selección de Apariencia (6 Plantillas)</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATES.map((tpl) => {
              const selected = tpl.id === templatePreset;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => selectTemplate(tpl)}
                  className={`rounded-xl border p-4 text-left transition ${
                    selected
                      ? "border-teal-700 ring-2 ring-teal-700"
                      : "border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <div className="mb-3 flex gap-1.5">
                    <span
                      className="h-5 w-5 rounded-full border"
                      style={{ backgroundColor: tpl.primary }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border"
                      style={{ backgroundColor: tpl.secondary }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border"
                      style={{ backgroundColor: tpl.accent }}
                    />
                  </div>
                  <div className="text-sm font-bold text-slate-900">{tpl.name}</div>
                  <p className="mt-1 text-xs text-slate-600">{tpl.desc}</p>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
