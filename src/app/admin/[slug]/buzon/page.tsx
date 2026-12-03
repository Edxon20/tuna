import React from "react";
import { InboxClient } from "@/components/admin/inbox-client";
import { requireTenantAccess } from "@/lib/auth/guards";
import { getCountryConfig } from "@/lib/currency/countries";

export default async function AdminInboxPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await requireTenantAccess(slug, {
    allowedRoles: ["OWNER", "ADMIN", "STAFF"],
    allowSuspendedRead: true,
  });

  const countryConfig = getCountryConfig(ctx.tenant.country);

  return (
    <InboxClient
      slug={ctx.tenant.slug}
      country={ctx.tenant.country}
      allowedIdTypes={countryConfig.allowedIdTypes}
    />
  );
}
