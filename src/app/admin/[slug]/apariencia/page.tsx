"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function AdminThemePage() {
  const { slug } = useParams<{ slug: string }>();
  const [primaryColor, setPrimaryColor] = useState("#0F766E");
  const [secondaryColor, setSecondaryColor] = useState("#115E59");
  const [accentColor, setAccentColor] = useState("#F59E0B");
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [heroCtaText, setHeroCtaText] = useState("Ver catálogo");
  const [contactAddress, setContactAddress] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/${slug}/theme`)
      .then((r) => r.json())
      .then((d) => {
        if (d.theme) {
          setPrimaryColor(d.theme.primaryColor ?? "#0F766E");
          setSecondaryColor(d.theme.secondaryColor ?? "#115E59");
          setAccentColor(d.theme.accentColor ?? "#F59E0B");
          setHeroTitle(d.theme.heroTitle ?? "");
          setHeroSubtitle(d.theme.heroSubtitle ?? "");
          setHeroCtaText(d.theme.heroCtaText ?? "Ver catálogo");
          setContactAddress(d.theme.contactAddress ?? "");
          setInstagramHandle(d.theme.instagramHandle ?? "");
        }
      })
      .catch(() => {});
  }, [slug]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/${slug}/theme`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryColor,
          secondaryColor,
          accentColor,
          heroTitle: heroTitle || null,
          heroSubtitle: heroSubtitle || null,
          heroCtaText: heroCtaText || null,
          contactAddress: contactAddress || null,
          instagramHandle: instagramHandle || null,
        }),
      });
      setMsg(res.ok ? "Apariencia actualizada en tu tienda." : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Apariencia y Marca</h1>
        <p className="text-sm text-slate-600">
          Personaliza colores, banner principal y datos de contacto sin complicar el rendimiento.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Theme Tokens</CardTitle>
          <CardDescription>Los cambios se reflejan de inmediato en /{slug}.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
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
              <Label>Título del Banner Hero</Label>
              <Input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label>Subtítulo</Label>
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
                <Label>Instagram</Label>
                <Input
                  placeholder="@mitienda"
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Dirección física</Label>
              <Input
                value={contactAddress}
                onChange={(e) => setContactAddress(e.target.value)}
              />
            </div>

            {msg && <p className="text-sm text-teal-700">{msg}</p>}

            <Button type="submit" disabled={saving} className="bg-teal-700 hover:bg-teal-800">
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Guardar apariencia
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
