"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FolderTree,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  Settings,
  ShieldAlert,
  Store,
  Upload,
  Users,
} from "lucide-react";
import { TunoHelpDialog } from "@/components/admin/tuno-help-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTransition } from "@/components/ui/page-transition";

export function AdminShell({
  slug,
  storeCode,
  storeName,
  country,
  role,
  status,
  impersonatedBy,
  children,
}: {
  slug: string;
  storeCode?: string | null;
  storeName: string;
  country: string;
  role: string;
  status: string;
  impersonatedBy: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const navItems = [
    { href: `/admin/${slug}`, label: "Resumen", icon: LayoutDashboard, exact: true },
    { href: `/admin/${slug}/buzon`, label: "Buzón de Pedidos", icon: Inbox },
    { href: `/admin/${slug}/productos`, label: "Productos", icon: Package },
    { href: `/admin/${slug}/productos/importar`, label: "Importar CSV/JSON", icon: Upload },
    { href: `/admin/${slug}/categorias`, label: "Categorías", icon: FolderTree },
    { href: `/admin/${slug}/clientes`, label: "Clientes (CRM)", icon: Users },
    { href: `/admin/${slug}/apariencia`, label: "Apariencia", icon: Palette },
    { href: `/admin/${slug}/medios`, label: "Medios WebP", icon: ImageIcon },
    { href: `/admin/${slug}/reportes`, label: "Reportes", icon: BarChart3 },
    { href: `/admin/${slug}/configuracion`, label: "Configuración", icon: Settings },
    { href: `/admin/${slug}/mensajes`, label: "Mensajes", icon: MessageSquare },
  ];

  async function handleSignOut() {
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleStopImpersonation() {
    const res = await fetch("/api/super-admin/stop-impersonating", { method: "POST" });
    const data = await res.json();
    router.push(data.redirectUrl ?? "/super-admin/tiendas");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {impersonatedBy && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" />
            <span>Modo Soporte (Impersonación Auditada activa) en {storeName}</span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-xs"
            onClick={handleStopImpersonation}
          >
            Salir de impersonación
          </Button>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        <aside className="w-full border-b bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between border-b p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Store className="h-4 w-4 shrink-0 text-teal-700" />
                <span className="truncate">{storeName}</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <Badge variant="secondary" className="text-[10px]">
                  {role}
                </Badge>
                {storeCode && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(storeCode);
                      setCopiedId(true);
                      window.setTimeout(() => setCopiedId(false), 1800);
                    }}
                    title="Copiar ID de tu tienda para enviar a Tuno"
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800"
                  >
                    {copiedId ? (
                      <>
                        <Check className="h-2.5 w-2.5 text-emerald-600" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5" />
                        {storeCode}
                      </>
                    )}
                  </button>
                )}
                <Badge
                  variant={status === "SUSPENDED" ? "destructive" : "outline"}
                  className="text-[10px]"
                >
                  {status}
                </Badge>
              </div>
            </div>
            <Link
              href={`/${slug}`}
              target="_blank"
              title="Ver tienda pública"
              className="rounded-lg border p-2 text-slate-600 hover:bg-slate-50 hover:text-teal-700"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>

          <nav className="flex gap-1 overflow-x-auto p-2 md:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/40"
            >
              <img
                src="/brand/tuno-wave.jpg"
                alt="Ayuda con Tuno"
                className="h-5 w-5 rounded-full border border-teal-600/30 bg-white object-cover"
              />
              <span>Ayuda con Tuno</span>
            </button>
          </nav>

          <div className="hidden border-t p-3 md:block">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-slate-600 hover:text-red-600"
              onClick={handleSignOut}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar sesión
            </Button>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      <TunoHelpDialog
        open={helpOpen}
        onOpenChange={setHelpOpen}
        slug={slug}
        country={country}
      />
    </div>
  );
}
