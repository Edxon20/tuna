import React from "react";
import { StorefrontCatalog } from "@/components/storefront/storefront-catalog";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { getStorefrontCatalog } from "@/lib/storefront/service";

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getStorefrontCatalog(slug);

  return (
    <div className="flex min-h-screen flex-col">
      <StorefrontHeader
        slug={data.tenant.slug}
        storeName={data.tenant.name}
        logoUrl={data.theme?.logoUrl}
        currency={data.tenant.currency}
        secondaryCurrency={data.tenant.secondaryCurrency}
        exchangeRate={data.exchangeRate?.rate ?? null}
      />

      <section
        className="relative overflow-hidden border-b px-4 py-12 text-white sm:px-6"
        style={{
          background: data.theme?.heroBannerUrl
            ? `linear-gradient(rgba(15, 23, 42, 0.55), rgba(15, 23, 42, 0.65)), url(${data.theme.heroBannerUrl}) center/cover`
            : `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
        }}
      >
        <div className="mx-auto max-w-6xl">
          <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            {data.theme?.heroTitle || data.tenant.name}
          </h1>
          {data.theme?.heroSubtitle && (
            <p className="mt-3 max-w-xl text-sm text-white/90 sm:text-base">
              {data.theme.heroSubtitle}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#catalogo"
              className="inline-flex items-center rounded-lg px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: "var(--tuna-accent)" }}
            >
              {data.theme?.heroCtaText || "Ver catálogo"}
            </a>
            {data.tenant.country === "VE" && data.exchangeRate && (
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                Tasa referencial: 1 USD = Bs. {Number(data.exchangeRate.rate).toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </section>

      <main className="flex-1">
        <StorefrontCatalog
          slug={data.tenant.slug}
          currency={data.tenant.currency}
          secondaryCurrency={data.tenant.secondaryCurrency}
          exchangeRate={data.exchangeRate?.rate ?? null}
          categories={data.categories}
          products={data.products}
        />
      </main>

      <footer className="border-t bg-white/80 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-6xl px-4">
          <span className="font-semibold text-slate-700">{data.tenant.name}</span>
          {data.theme?.contactAddress && ` · ${data.theme.contactAddress}`}
          {data.theme?.instagramHandle && ` · @${data.theme.instagramHandle.replace(/^@/, "")}`}
          {" · Impulsado por TUNA"}
        </div>
      </footer>
    </div>
  );
}
