import React from "react";
import { CheckoutClient } from "@/components/storefront/checkout-client";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { getStorefrontCatalog } from "@/lib/storefront/service";

export default async function StorefrontCheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getStorefrontCatalog(slug);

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
      <CheckoutClient
        slug={data.tenant.slug}
        storeName={data.tenant.name}
        country={data.tenant.country}
        currency={data.tenant.currency}
        secondaryCurrency={data.tenant.secondaryCurrency}
        exchangeRate={data.exchangeRate?.rate ?? null}
      />
    </div>
  );
}
