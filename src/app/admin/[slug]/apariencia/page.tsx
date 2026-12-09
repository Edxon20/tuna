"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Check, LayoutGrid, Loader2, Palette, Save, Share2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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
    id: "VISUAL_CATEGORIES",
    name: "Diseño 1 · Portada Visual (Marketplace)",
    desc: "Banner principal + tarjetas visuales de categorías + catálogo en cuadrícula adaptable a móvil.",
  },
  {
    id: "HERO_TAGS",
    name: "Diseño 2 · Listas por Categoría (Vertical)",
    desc: "Categorías como listas grandes hacia abajo con productos en filas amplias, ideal para pedir rápido en móvil.",
  },
  {
    id: "COMPACT_MOBILE",
    name: "Diseño 3 · Vitrina Marketing (Conversión)",
    desc: "Portada promocional de alto impacto, destacados en grande, bloques de marca y llamado a la acción móvil.",
  },
] as const;

export default function AdminThemePage() {
  const { slug } = useParams<{ slug: string }>();
  const [templatePreset, setTemplatePreset] = useState("BODEGA");
  const [layoutPreset, setLayoutPreset] = useState("VISUAL_CATEGORIES");
  const [pickerOpen, setPickerOpen] = useState(false);

  const [primaryColor, setPrimaryColor] = useState("#0F766E");
  const [secondaryColor, setSecondaryColor] = useState("#115E59");
  const [accentColor, setAccentColor] = useState("#F59E0B");
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [heroCtaText, setHeroCtaText] = useState("Ver catálogo");
  const [contactAddress, setContactAddress] = useState("");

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
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/${slug}/theme`)
      .then((r) => r.json())
      .then((d) => {
        if (d.theme) {
          setTemplatePreset(d.theme.templatePreset ?? "BODEGA");
          setLayoutPreset(d.theme.layoutPreset ?? "VISUAL_CATEGORIES");
          setPrimaryColor(d.theme.primaryColor ?? "#0F766E");
          setSecondaryColor(d.theme.secondaryColor ?? "#115E59");
          setAccentColor(d.theme.accentColor ?? "#F59E0B");
          setHeroTitle(d.theme.heroTitle ?? "");
          setHeroSubtitle(d.theme.heroSubtitle ?? "");
          setHeroCtaText(d.theme.heroCtaText ?? "Ver catálogo");
          setContactAddress(d.theme.contactAddress ?? "");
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
      .catch(() => {});
  }, [slug]);

  function selectTemplate(tpl: (typeof TEMPLATES)[number]) {
    setTemplatePreset(tpl.id);
    setPrimaryColor(tpl.primary);
    setSecondaryColor(tpl.secondary);
    setAccentColor(tpl.accent);
    setPickerOpen(false);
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

        <Button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="bg-teal-700 text-white hover:bg-teal-800"
        >
          <Sparkles className="mr-1.5 h-4 w-4" />
          Selección de Apariencia
        </Button>
      </div>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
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
                  <p className="mt-1 text-xs text-slate-600">{l.desc}</p>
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
