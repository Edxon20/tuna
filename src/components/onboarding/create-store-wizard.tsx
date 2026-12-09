"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Store, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/validation/slug";

const COUNTRY_GROUPS = [
  {
    continent: "LATAM",
    countries: [
      { code: "AR", name: "Argentina", dbCountry: "VE" as const, currencyLabel: "ARS / USD" },
      { code: "BO", name: "Bolivia", dbCountry: "VE" as const, currencyLabel: "BOB / USD" },
      { code: "BR", name: "Brasil", dbCountry: "VE" as const, currencyLabel: "BRL / USD" },
      { code: "CL", name: "Chile", dbCountry: "VE" as const, currencyLabel: "CLP / USD" },
      { code: "CO", name: "Colombia", dbCountry: "VE" as const, currencyLabel: "COP / USD" },
      { code: "CR", name: "Costa Rica", dbCountry: "VE" as const, currencyLabel: "CRC / USD" },
      { code: "EC", name: "Ecuador", dbCountry: "VE" as const, currencyLabel: "USD" },
      { code: "SV", name: "El Salvador", dbCountry: "VE" as const, currencyLabel: "USD" },
      { code: "GT", name: "Guatemala", dbCountry: "VE" as const, currencyLabel: "GTQ / USD" },
      { code: "HN", name: "Honduras", dbCountry: "VE" as const, currencyLabel: "HNL / USD" },
      { code: "MX", name: "México", dbCountry: "MX" as const, currencyLabel: "MXN ($)" },
      { code: "NI", name: "Nicaragua", dbCountry: "VE" as const, currencyLabel: "NIO / USD" },
      { code: "PA", name: "Panamá", dbCountry: "VE" as const, currencyLabel: "USD" },
      { code: "PY", name: "Paraguay", dbCountry: "VE" as const, currencyLabel: "PYG / USD" },
      { code: "PE", name: "Perú", dbCountry: "VE" as const, currencyLabel: "PEN / USD" },
      { code: "DO", name: "República Dominicana", dbCountry: "VE" as const, currencyLabel: "DOP / USD" },
      { code: "UY", name: "Uruguay", dbCountry: "VE" as const, currencyLabel: "UYU / USD" },
      { code: "VE", name: "Venezuela", dbCountry: "VE" as const, currencyLabel: "USD ($) + Bs. (BCV)" },
    ],
  },
  {
    continent: "Estados Unidos",
    countries: [
      { code: "US", name: "Estados Unidos", dbCountry: "VE" as const, currencyLabel: "USD ($)" },
    ],
  },
  {
    continent: "Europa",
    countries: [
      { code: "DE", name: "Alemania", dbCountry: "VE" as const, currencyLabel: "EUR / USD" },
      { code: "ES", name: "España", dbCountry: "VE" as const, currencyLabel: "EUR / USD" },
      { code: "FR", name: "Francia", dbCountry: "VE" as const, currencyLabel: "EUR / USD" },
      { code: "IT", name: "Italia", dbCountry: "VE" as const, currencyLabel: "EUR / USD" },
      { code: "PT", name: "Portugal", dbCountry: "VE" as const, currencyLabel: "EUR / USD" },
      { code: "GB", name: "Reino Unido", dbCountry: "VE" as const, currencyLabel: "GBP / USD" },
    ],
  },
];

const RUBRO_OPTIONS = [
  {
    value: "TIENDA_GENERAL",
    title: "Tienda General / Abastos",
    desc: "Categorías de snacks, bebidas y despensa listas.",
  },
  {
    value: "REPOSTERIA",
    title: "Repostería y Tortas",
    desc: "Tortas, cupcakes y variantes por porciones/sabor.",
  },
  {
    value: "ROPA_MODA",
    title: "Ropa y Moda",
    desc: "Prendas con variantes por talla y color.",
  },
  {
    value: "DESDE_CERO",
    title: "Empezar desde cero",
    desc: "Sin plantillas ni categorías iniciales, 100% libre.",
  },
] as const;

export function CreateStoreWizard({
  sessionUser = null,
}: {
  sessionUser?: { id: string; name: string; email: string } | null;
}) {
  const router = useRouter();
  const [ownerName, setOwnerName] = useState(sessionUser?.name ?? "");
  const [email, setEmail] = useState(sessionUser?.email ?? "");
  const [password, setPassword] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [selectedCountryCode, setSelectedCountryCode] = useState("VE");
  const [countrySearch, setCountrySearch] = useState("");
  const [country, setCountry] = useState<"MX" | "VE">("VE");
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [rubro, setRubro] = useState<(typeof RUBRO_OPTIONS)[number]["value"]>("TIENDA_GENERAL");

  const [slugStatus, setSlugStatus] = useState<{
    checking: boolean;
    available: boolean | null;
    message: string;
  }>({ checking: false, available: null, message: "" });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const clean = slug.trim().toLowerCase();
    const timer = setTimeout(async () => {
      if (clean.length < 3) {
        setSlugStatus({
          checking: false,
          available: null,
          message: clean ? "Mínimo 3 caracteres." : "",
        });
        return;
      }

      setSlugStatus({ checking: true, available: null, message: "Verificando disponibilidad..." });
      try {
        const res = await fetch(`/api/onboarding/check-slug?slug=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (!res.ok) {
          setSlugStatus({
            checking: false,
            available: false,
            message: data?.error?.message ?? "Slug inválido.",
          });
          return;
        }
        if (data.available) {
          setSlugStatus({
            checking: false,
            available: true,
            message: `Disponible: /${data.slug}`,
          });
        } else {
          setSlugStatus({
            checking: false,
            available: false,
            message:
              data.reason === "RESERVED"
                ? "Este nombre está reservado por la plataforma."
                : "Ya existe una tienda con este enlace.",
          });
        }
      } catch {
        setSlugStatus({ checking: false, available: null, message: "" });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [slug]);

  useEffect(() => {
    if (!sessionUser) return;
    const timer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem("tuna_pending_onboarding");
        if (!raw) return;
        const pending = JSON.parse(raw) as {
          storeName: string;
          slug: string;
          country: "MX" | "VE";
          whatsappPhone: string;
          rubro: (typeof RUBRO_OPTIONS)[number]["value"];
        };
        window.localStorage.removeItem("tuna_pending_onboarding");
        setStoreName(pending.storeName);
        setSlug(pending.slug);
        setSlugTouched(true);
        setCountry(pending.country);
        setWhatsappPhone(pending.whatsappPhone);
        setRubro(pending.rubro);
        setSubmitting(true);

        fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(pending),
        })
          .then(async (res) => {
            const data = await res.json();
            if (!res.ok) {
              setErrorMsg(data?.error?.message ?? "No se pudo crear la tienda.");
              setSubmitting(false);
              return;
            }
            router.push(data.redirectUrl ?? `/admin/${data.tenant.slug}`);
            router.refresh();
          })
          .catch(() => {
            setErrorMsg("Error de conexión al crear la tienda.");
            setSubmitting(false);
          });
      } catch {
        // ignore invalid localStorage
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [sessionUser, router]);

  async function handleGoogleSignIn() {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const res = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          callbackURL: "/crear-tienda",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        setErrorMsg(
          data?.message ??
            "Google OAuth no está configurado aún en este entorno (faltan credenciales GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)."
        );
        setGoogleLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setErrorMsg("No se pudo iniciar la autenticación con Google.");
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!sessionUser) {
      try {
        window.localStorage.setItem(
          "tuna_pending_onboarding",
          JSON.stringify({
            storeName: storeName.trim(),
            slug: slug.trim().toLowerCase(),
            country,
            whatsappPhone: whatsappPhone.trim(),
            rubro,
          })
        );
      } catch {
        // ignore
      }
      await handleGoogleSignIn();
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName,
          slug: slug.trim().toLowerCase(),
          country,
          whatsappPhone,
          rubro,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "No se pudo crear la tienda.");
        setSubmitting(false);
        return;
      }

      router.push(data.redirectUrl ?? `/admin/${data.tenant.slug}`);
      router.refresh();
    } catch {
      setErrorMsg("Error de conexión al crear la tienda.");
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-2xl shadow-sm">
      <CardHeader>
        <div className="mb-2 flex items-center gap-2 text-teal-700">
          <Store className="h-5 w-5" />
          <span className="text-sm font-semibold">Onboarding TUNA</span>
        </div>
        <CardTitle className="text-2xl">Crea tu tienda online en 2 minutos</CardTitle>
        <CardDescription>
          Configura tu país, moneda, WhatsApp y plantilla inicial. Tendrás 33 días de prueba
          gratis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {submitting || googleLoading ? (
          <div className="flex flex-col items-center justify-center gap-4 py-16 text-center animate-in fade-in duration-200">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700/10 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
            <div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {googleLoading
                  ? "Conectando con Google..."
                  : "Preparando tu tienda y panel..."}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Esto tomará solo un momento.
              </p>
            </div>
          </div>
        ) : (
          <>
            {sessionUser ? (
              <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-sm">
                <div className="font-semibold text-emerald-900">
                  Cuenta verificada con Google: {sessionUser.name} ({sessionUser.email})
                </div>
              </div>
            ) : (
              <div className="mb-5 rounded-xl border bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Completa los datos de tu tienda y al final continuarás con <strong>Google</strong>{" "}
                para verificar tu cuenta y entrar directo a tu panel.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="storeName">Nombre de tu tienda</Label>
              <Input
                id="storeName"
                required
                placeholder="Ej. Pastelería Luna"
                value={storeName}
                onChange={(e) => {
                  const val = e.target.value;
                  setStoreName(val);
                  if (!slugTouched) {
                    setSlug(slugify(val));
                  }
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Enlace de tu tienda (slug)</Label>
              <Input
                id="slug"
                required
                placeholder="pasteleria-luna"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
              />
              {slugStatus.message && (
                <p
                  className={`flex items-center gap-1.5 text-xs ${
                    slugStatus.available === true
                      ? "text-emerald-700"
                      : slugStatus.available === false
                        ? "text-red-600"
                        : "text-slate-500"
                  }`}
                >
                  {slugStatus.checking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {slugStatus.available === true && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {slugStatus.available === false && <XCircle className="h-3.5 w-3.5" />}
                  {slugStatus.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>País y Moneda (LATAM, EE.UU., Europa)</Label>
              <Input
                placeholder="Buscar país..."
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                className="h-8 text-xs"
              />
              <select
                className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                value={selectedCountryCode}
                onChange={(e) => {
                  const code = e.target.value;
                  setSelectedCountryCode(code);
                  const found = COUNTRY_GROUPS.flatMap((g) => g.countries).find(
                    (c) => c.code === code
                  );
                  if (found) setCountry(found.dbCountry);
                }}
              >
                {COUNTRY_GROUPS.map((group) => {
                  const normalize = (s: string) =>
                    s
                      .normalize("NFD")
                      .replace(/[\u0300-\u036f]/g, "")
                      .toLowerCase();
                  const q = normalize(countrySearch.trim());
                  const filtered = group.countries.filter((c) =>
                    normalize(c.name).includes(q)
                  );
                  if (filtered.length === 0) return null;
                  return (
                    <optgroup key={group.continent} label={group.continent}>
                      {filtered.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name} — {c.currencyLabel}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="whatsappPhone">WhatsApp de pedidos</Label>
              <Input
                id="whatsappPhone"
                required
                placeholder={country === "VE" ? "+58 414 1234567" : "+52 55 1234 5678"}
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
              />
              <p className="text-xs text-slate-500">
                Aquí llegarán los clientes al finalizar su pedido.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Rubro / Plantilla inicial</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {RUBRO_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRubro(opt.value)}
                  className={`rounded-lg border p-3 text-left transition ${
                    rubro === opt.value
                      ? "border-teal-700 bg-teal-50 ring-1 ring-teal-700 dark:border-teal-400 dark:bg-teal-950/60 dark:ring-teal-400"
                      : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-900">{opt.title}</div>
                  <div className="mt-0.5 text-xs text-slate-600">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <Button
            type="submit"
            disabled={
              submitting ||
              googleLoading ||
              slugStatus.available !== true ||
              storeName.trim().length < 2 ||
              whatsappPhone.trim().length < 8
            }
            className="w-full bg-teal-700 py-5 text-base text-white hover:bg-teal-800"
          >
            {submitting || googleLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {googleLoading ? "Redirigiendo a Google..." : "Creando tu tienda..."}
              </>
            ) : sessionUser ? (
              "Crear tienda y entrar a mi panel"
            ) : (
              "Crear tienda y continuar con Google"
            )}
          </Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
