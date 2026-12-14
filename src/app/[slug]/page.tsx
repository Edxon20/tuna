import React from "react";
import { StorefrontCatalog } from "@/components/storefront/storefront-catalog";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { StorefrontSocialBar } from "@/components/storefront/storefront-social-bar";
import { getStorefrontCatalog } from "@/lib/storefront/service";

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getStorefrontCatalog(slug, {}, { allowMaintenancePreview: true });
  const isMaintenanceMode = Boolean(data.isMaintenanceMode);
  const layoutPreset = data.theme?.layoutPreset ?? "VISUAL_CATEGORIES";
  const templatePreset = data.theme?.templatePreset ?? "BODEGA";
  const customCfg =
    data.theme?.customDesignEnabled && layoutPreset === "CUSTOM_DESIGN"
      ? (data.theme.customDesignConfig as {
          designName?: string;
          badgeText?: string;
          bannerMessage?: string;
          heroTitle?: string;
          heroSubtitle?: string;
          customCss?: string;
        } | null)
      : null;

  return (
    <div className="flex min-h-screen flex-col">
      {customCfg?.customCss && (
        <style dangerouslySetInnerHTML={{ __html: customCfg.customCss }} />
      )}
      {customCfg?.bannerMessage && (
        <div
          className="px-4 py-2 text-center text-xs font-bold text-slate-950"
          style={{ backgroundColor: "var(--tuna-accent)" }}
        >
          {customCfg.bannerMessage}
        </div>
      )}

      {isMaintenanceMode && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-3 dark:border-amber-700/60 dark:bg-amber-950/40">
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 text-center sm:text-left">
            <img
              src="/brand/tuno-curious.jpg"
              alt="Tuno mantenimiento"
              className="h-11 w-11 shrink-0 rounded-full border border-amber-400 bg-white object-cover"
            />
            <div>
              <p className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Aviso de Tuno: Esta tienda se encuentra temporalmente en mantenimiento
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Por ahora solo se muestran 5 productos de vista previa mientras se actualiza el servicio.
              </p>
            </div>
          </div>
        </div>
      )}
      <StorefrontHeader
        slug={data.tenant.slug}
        storeName={data.tenant.name}
        logoUrl={data.theme?.logoUrl}
        currency={data.tenant.currency}
        secondaryCurrency={data.tenant.secondaryCurrency}
        exchangeRate={data.exchangeRate?.rate ?? null}
        categories={data.categories}
      />

      {customCfg ? (
        <section
          className="relative overflow-hidden border-b px-4 py-14 text-white sm:px-6"
          style={{
            background: data.theme?.heroBannerUrl
              ? `linear-gradient(rgba(15, 23, 42, 0.58), rgba(15, 23, 42, 0.72)), url(${data.theme.heroBannerUrl}) center/cover`
              : `linear-gradient(135deg, var(--tuna-primary), var(--tuna-secondary))`,
          }}
        >
          <div className="mx-auto max-w-6xl">
            <span
              className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-950"
              style={{ backgroundColor: "var(--tuna-accent)" }}
            >
              {customCfg.badgeText || customCfg.designName || "Diseño Exclusivo"}
            </span>
            <h1 className="mt-4 max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">
              {customCfg.heroTitle || data.theme?.heroTitle || data.tenant.name}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-white/90 sm:text-base">
              {customCfg.heroSubtitle ||
                data.theme?.heroSubtitle ||
                "Diseño exclusivo creado a la medida."}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#catalogo"
                className="inline-flex items-center rounded-full px-6 py-3 text-sm font-bold shadow-md transition hover:opacity-95"
                style={{ backgroundColor: "var(--tuna-accent)", color: "#0F172A" }}
              >
                {data.theme?.heroCtaText || "Ver catálogo"}
              </a>
              {data.tenant.country === "VE" && data.exchangeRate && (
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                  {data.tenant.useManualExchangeRate ? "Tasa de tienda" : "Tasa BCV"}: 1{" "}
                  {data.tenant.currency} = Bs. {Number(data.exchangeRate.rate).toFixed(2)}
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
      ) : layoutPreset === "HERO_TAGS" ? (
        <section className="border-b border-slate-200 bg-slate-50/70 px-4 py-10 text-center sm:px-6 sm:py-14 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="mx-auto max-w-3xl">
            <p
              className="text-xs font-bold uppercase tracking-[0.2em]"
              style={{ color: "var(--tuna-primary)" }}
            >
              Boutique · {data.tenant.name}
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              {data.theme?.heroTitle || data.tenant.name}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base dark:text-slate-300">
              {data.theme?.heroSubtitle ||
                "Selección curada de productos con fotografía en primer plano y pedido directo."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {data.tenant.country === "VE" && data.exchangeRate && (
                <span className="rounded-full border border-slate-300 bg-white px-3.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {data.tenant.useManualExchangeRate ? "Tasa tienda" : "Tasa BCV"}: 1 {data.tenant.currency} = Bs.{" "}
                  {Number(data.exchangeRate.rate).toFixed(2)}
                </span>
              )}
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
                    1 {data.tenant.currency} = Bs. {Number(data.exchangeRate.rate).toFixed(2)}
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
                  {data.tenant.useManualExchangeRate ? "Tasa de tienda" : "Tasa BCV"}: 1 {data.tenant.currency} = Bs.{" "}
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
          <div className="group mt-1 inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-xs transition hover:border-teal-600/40 dark:border-slate-800 dark:bg-slate-900">
            <img
              src="/brand/tuno-wave.jpg"
              alt="Tuno mascota de TUNA"
              className="h-8 w-8 rounded-full border border-teal-600/20 bg-white object-cover transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
            />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {data.tenant.name}
                {data.theme?.contactAddress && ` · ${data.theme.contactAddress}`}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Impulsado por <strong className="text-teal-700 dark:text-teal-400">TUNA</strong> · ¡Gracias por tu visita!
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
