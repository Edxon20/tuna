import React from "react";
import { StorefrontCatalog } from "@/components/storefront/storefront-catalog";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { StorefrontMessages } from "@/components/storefront/storefront-messages";
import { StorefrontSocialBar } from "@/components/storefront/storefront-social-bar";
import { getStorefrontCatalog } from "@/lib/storefront/service";

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getStorefrontCatalog(slug);
  const layoutPreset = data.theme?.layoutPreset ?? "VISUAL_CATEGORIES";
  const templatePreset = data.theme?.templatePreset ?? "BODEGA";

  return (
    <div className="flex min-h-screen flex-col">
      <StorefrontHeader
        slug={data.tenant.slug}
        storeName={data.tenant.name}
        logoUrl={data.theme?.logoUrl}
        currency={data.tenant.currency}
        secondaryCurrency={data.tenant.secondaryCurrency}
        exchangeRate={data.exchangeRate?.rate ?? null}
        categories={data.categories}
      />

      {layoutPreset === "HERO_TAGS" ? (
        <section
          className="border-b px-4 py-6 text-white sm:px-6"
          style={{
            background: `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
          }}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {data.theme?.heroTitle || data.tenant.name}
              </h1>
              <p className="mt-1 text-xs text-white/90 sm:text-sm">
                {data.theme?.heroSubtitle || "Explora cada categoría en lista y pide al instante."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.tenant.country === "VE" && data.exchangeRate && (
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                  {data.tenant.useManualExchangeRate ? "Tasa tienda" : "Tasa BCV"}: 1 USD = Bs.{" "}
                  {Number(data.exchangeRate.rate).toFixed(2)}
                </span>
              )}
              <StorefrontSocialBar
                variant="hero"
                instagramHandle={data.theme?.instagramHandle}
                showInstagram={data.theme?.showInstagram}
                tiktokHandle={data.theme?.tiktokHandle}
                showTiktok={data.theme?.showTiktok}
                whatsappContact={data.theme?.whatsappContact}
                showWhatsapp={data.theme?.showWhatsapp}
                fallbackWhatsappPhone={data.tenant.whatsappPhone}
                youtubeHandle={data.theme?.youtubeHandle}
                showYoutube={data.theme?.showYoutube}
                twitchHandle={data.theme?.twitchHandle}
                showTwitch={data.theme?.showTwitch}
              />
            </div>
          </div>
        </section>
      ) : layoutPreset === "COMPACT_MOBILE" ? (
        <section
          className="relative overflow-hidden border-b px-4 py-10 text-white sm:px-6 sm:py-14"
          style={{
            background: data.theme?.heroBannerUrl
              ? `linear-gradient(rgba(15, 23, 42, 0.62), rgba(15, 23, 42, 0.72)), url(${data.theme.heroBannerUrl}) center/cover`
              : `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
          }}
        >
          <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur">
                Tienda Oficial · Pedido Directo
              </span>
              <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                {data.theme?.heroTitle || data.tenant.name}
              </h1>
              <p className="mt-3 max-w-xl text-sm text-white/90 sm:text-base">
                {data.theme?.heroSubtitle ||
                  "Descubre nuestros productos estrella, arma tu pedido en segundos y recíbelo rápido."}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#catalogo"
                  className="inline-flex items-center rounded-full px-6 py-3 text-sm font-bold shadow-md transition hover:opacity-95"
                  style={{ backgroundColor: "var(--tuna-accent)", color: "#0F172A" }}
                >
                  {data.theme?.heroCtaText || "Ver catálogo"}
                </a>
                <a
                  href="#mensajes"
                  className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Enviar mensaje
                </a>
              </div>
              <div className="mt-5 flex justify-start">
                <StorefrontSocialBar
                  variant="hero"
                  instagramHandle={data.theme?.instagramHandle}
                  showInstagram={data.theme?.showInstagram}
                  tiktokHandle={data.theme?.tiktokHandle}
                  showTiktok={data.theme?.showTiktok}
                  whatsappContact={data.theme?.whatsappContact}
                  showWhatsapp={data.theme?.showWhatsapp}
                  fallbackWhatsappPhone={data.tenant.whatsappPhone}
                  youtubeHandle={data.theme?.youtubeHandle}
                  showYoutube={data.theme?.showYoutube}
                  twitchHandle={data.theme?.twitchHandle}
                  showTwitch={data.theme?.showTwitch}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 md:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <p className="text-2xl font-black">{data.products.length}+</p>
                <p className="mt-1 text-xs text-white/85">Productos disponibles</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <p className="text-2xl font-black">{data.categories.length}</p>
                <p className="mt-1 text-xs text-white/85">Categorías activas</p>
              </div>
              {data.tenant.country === "VE" && data.exchangeRate && (
                <div className="col-span-2 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
                    {data.tenant.useManualExchangeRate ? "Tasa de tienda" : "Tasa BCV del día"}
                  </p>
                  <p className="mt-1 text-lg font-extrabold">
                    1 USD = Bs. {Number(data.exchangeRate.rate).toFixed(2)}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section
          className="relative overflow-hidden border-b px-4 py-12 text-white sm:px-6"
          style={{
            background: data.theme?.heroBannerUrl
              ? `linear-gradient(rgba(15, 23, 42, 0.55), rgba(15, 23, 42, 0.65)), url(${data.theme.heroBannerUrl}) center/cover`
              : `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
          }}
        >
          <div className="mx-auto max-w-6xl">
            <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
              {data.tenant.name}
            </h1>
            <p className="mt-3 max-w-xl text-sm text-white/90 sm:text-base">
              {data.theme?.heroSubtitle ||
                data.theme?.heroTitle ||
                "Explora nuestras categorías y arma tu pedido directo a WhatsApp."}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#catalogo"
                className="inline-flex items-center rounded-lg px-5 py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-95"
                style={{ backgroundColor: "var(--tuna-accent)", color: "#0F172A" }}
              >
                {data.theme?.heroCtaText || "Ver catálogo"}
              </a>
              {data.tenant.country === "VE" && data.exchangeRate && (
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                  {data.tenant.useManualExchangeRate ? "Tasa de tienda" : "Tasa BCV"}: 1 USD = Bs.{" "}
                  {Number(data.exchangeRate.rate).toFixed(2)}
                </span>
              )}
            </div>
            <div className="mt-5 flex justify-start">
              <StorefrontSocialBar
                variant="hero"
                instagramHandle={data.theme?.instagramHandle}
                showInstagram={data.theme?.showInstagram}
                tiktokHandle={data.theme?.tiktokHandle}
                showTiktok={data.theme?.showTiktok}
                whatsappContact={data.theme?.whatsappContact}
                showWhatsapp={data.theme?.showWhatsapp}
                fallbackWhatsappPhone={data.tenant.whatsappPhone}
                youtubeHandle={data.theme?.youtubeHandle}
                showYoutube={data.theme?.showYoutube}
                twitchHandle={data.theme?.twitchHandle}
                showTwitch={data.theme?.showTwitch}
              />
            </div>
          </div>
        </section>
      )}

      <main className="flex-1">
        <StorefrontCatalog
          slug={data.tenant.slug}
          currency={data.tenant.currency}
          secondaryCurrency={data.tenant.secondaryCurrency}
          exchangeRate={data.exchangeRate?.rate ?? null}
          layoutPreset={layoutPreset}
          templatePreset={templatePreset}
          categories={data.categories}
          products={data.products}
        />
      </main>

      <StorefrontMessages slug={data.tenant.slug} storeName={data.tenant.name} />

      <footer className="border-t border-slate-200 bg-white/80 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4">
          <StorefrontSocialBar
            variant="footer"
            instagramHandle={data.theme?.instagramHandle}
            showInstagram={data.theme?.showInstagram}
            tiktokHandle={data.theme?.tiktokHandle}
            showTiktok={data.theme?.showTiktok}
            whatsappContact={data.theme?.whatsappContact}
            showWhatsapp={data.theme?.showWhatsapp}
            fallbackWhatsappPhone={data.tenant.whatsappPhone}
            youtubeHandle={data.theme?.youtubeHandle}
            showYoutube={data.theme?.showYoutube}
            twitchHandle={data.theme?.twitchHandle}
            showTwitch={data.theme?.showTwitch}
          />
          <div>
            <span className="font-semibold text-slate-700 dark:text-slate-200">{data.tenant.name}</span>
            {data.theme?.contactAddress && ` · ${data.theme.contactAddress}`}
            {" · Impulsado por TUNA"}
          </div>
        </div>
      </footer>
    </div>
  );
}
