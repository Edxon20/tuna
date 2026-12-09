"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ nextUrl }: { nextUrl?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.message ?? "Correo o contraseña incorrectos.");
        setLoading(false);
        return;
      }

      if (nextUrl) {
        router.push(nextUrl);
      } else if (data?.user?.role === "admin") {
        router.push("/super-admin");
      } else {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setErrorMsg("Error de conexión al iniciar sesión.");
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          callbackURL: nextUrl ?? "/admin",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        setErrorMsg(
          data?.message ??
            "Google OAuth no está configurado aún en este entorno."
        );
        setLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setErrorMsg("No se pudo iniciar sesión con Google.");
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md shadow-sm">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">
          <Store className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">Inicia sesión en TUNA</CardTitle>
        <CardDescription>Accede al panel de tu tienda o al control global.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center animate-in fade-in duration-200">
            <Loader2 className="h-8 w-8 animate-spin text-teal-700 dark:text-teal-400" />
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Iniciando sesión...
            </div>
          </div>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="mb-4 w-full font-semibold"
            >
              Continuar con Google
            </Button>

            <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@mitienda.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full bg-teal-700 hover:bg-teal-800">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Ingresando...
              </>
            ) : (
              "Entrar"
            )}
          </Button>

          <p className="pt-2 text-center text-sm text-slate-600">
            ¿Aún no tienes tienda?{" "}
            <Link href="/crear-tienda" className="font-semibold text-teal-700 hover:underline">
              Créala gratis aquí
            </Link>
          </p>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
