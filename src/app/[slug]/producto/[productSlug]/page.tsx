import React from "react";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/storefront/product-detail-client";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { AppError } from "@/lib/http/errors";
import { getStorefrontProductDetail } from "@/lib/storefront/service";

export default async function StorefrontProductPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}) {
  const { slug, productSlug } = await params;

  let data;
  try {
    data = await getStorefrontProductDetail(slug, productSlug);
  } catch (err) {
    if (err instanceof AppError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  return (
    <div className="min-h-screen">
      <StorefrontHeader
        slug={data.tenant.slug}
        storeName={data.tenant.name}
        logoUrl={data.theme?.logoUrl}
        currency={data.tenant.currency}
        secondaryCurrency={data.tenant.secondaryCurrency}
        exchangeRate={data.exchangeRate?.rate ?? null}
      />
      <ProductDetailClient
        slug={data.tenant.slug}
        currency={data.tenant.currency}
        secondaryCurrency={data.tenant.secondaryCurrency}
        exchangeRate={data.exchangeRate?.rate ?? null}
        product={data.product}
      />
    </div>
  );
}
