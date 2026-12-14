import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, Box, LayoutDashboard, MessageSquare, ShieldCheck, Store } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { AppError } from "@/lib/http/errors";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireSuperAdmin({ allowWhileImpersonating: false });
  } catch (err) {
    if (err instanceof AppError && err.status === 401) {
      redirect("/login?next=/super-admin");
    }
    redirect("/admin");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 font-bold">
            <ShieldCheck className="h-5 w-5 text-teal-400" />
            <span>TUNA · Super Admin</span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/super-admin" className="flex items-center gap-1.5 hover:text-teal-300">
              <LayoutDashboard className="h-4 w-4" />
              Métricas
            </Link>
            <Link
              href="/super-admin/tiendas"
              className="flex items-center gap-1.5 hover:text-teal-300"
            >
              <Store className="h-4 w-4" />
              Tiendas
            </Link>
            <Link
              href="/super-admin/almacen-premium"
              className="flex items-center gap-1.5 font-semibold text-amber-300 hover:text-amber-200"
            >
              <Box className="h-4 w-4" />
              Almacén 3D
            </Link>
            <Link
              href="/super-admin/mensajes"
              className="flex items-center gap-1.5 hover:text-teal-300"
            >
              <MessageSquare className="h-4 w-4" />
              Mensajes
            </Link>
            <Link
              href="/super-admin/auditoria"
              className="flex items-center gap-1.5 hover:text-teal-300"
            >
              <Activity className="h-4 w-4" />
              Auditoría
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
