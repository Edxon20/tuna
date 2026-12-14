import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireTenantAccess } from "@/lib/auth/guards";
import { AppError } from "@/lib/http/errors";

export default async function TenantAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let ctx;
  try {
    ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      allowSuspendedRead: true,
    });
  } catch (err) {
    if (err instanceof AppError && err.status === 401) {
      redirect(`/login?next=/admin/${slug}`);
    }
    redirect("/admin");
  }

  return (
    <AdminShell
      slug={ctx.tenant.slug}
      storeName={ctx.tenant.name}
      country={ctx.tenant.country}
      role={ctx.member.role}
      status={ctx.tenant.status}
      impersonatedBy={ctx.impersonatedBy}
    >
      {ctx.isOperationalBlocked && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Esta tienda está en estado <strong>{ctx.tenant.status}</strong>. Las acciones de edición y
          el storefront público se encuentran bloqueados hasta reactivarla.
        </div>
      )}
      {children}
    </AdminShell>
  );
}
