import React from "react";
import { notFound } from "next/navigation";
import { resolveTenantContext } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { CartProvider } from "@/components/storefront/cart-provider";
import { PageTransition } from "@/components/ui/page-transition";
import { AppError } from "@/lib/http/errors";

const FONT_MAP: Record<string, string> = {
  INTER: "ui-sans-serif, system-ui, sans-serif",
  PLUS_JAKARTA_SANS: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
  PLAYFAIR_DISPLAY: "'Playfair Display', Georgia, serif",
  DM_SANS: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
  POPPINS: "'Poppins', ui-sans-serif, system-ui, sans-serif",
};

export default async function StorefrontLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let tenant;
  try {
    const resolved = await resolveTenantContext(slug, { allowBlocked: false });
    tenant = resolved.tenant;
  } catch (err) {
    if (err instanceof AppError && err.code === "TENANT_SUSPENDED") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
          <div className="max-w-md rounded-2xl border bg-white p-8 shadow-sm">
            <h1 className="text-xl font-bold text-slate-900">Tienda no disponible</h1>
            <p className="mt-2 text-sm text-slate-600">{err.message}</p>
          </div>
        </div>
      );
    }
    notFound();
  }

  const theme = await prisma.storeTheme.findUnique({
    where: { tenantId: tenant.id },
  });

  const themeStyle = {
    "--tuna-primary": theme?.primaryColor ?? "#0F766E",
    "--tuna-secondary": theme?.secondaryColor ?? "#115E59",
    "--tuna-accent": theme?.accentColor ?? "#F59E0B",
    "--tuna-bg": theme?.backgroundColor ?? "#FFFFFF",
    "--tuna-text": theme?.textColor ?? "#0F172A",
    "--tuna-font": FONT_MAP[theme?.fontFamily ?? "INTER"] ?? FONT_MAP.INTER,
  } as React.CSSProperties;

  return (
    <CartProvider storeSlug={tenant.slug}>
      <div
        style={{
          ...themeStyle,
          fontFamily: "var(--tuna-font)",
        }}
        className="tuna-storefront min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100"
      >
        <PageTransition>{children}</PageTransition>
      </div>
    </CartProvider>
  );
}
