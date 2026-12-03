import React from "react";
import { notFound } from "next/navigation";
import { OrderConfirmationClient } from "@/components/storefront/order-confirmation-client";
import { AppError } from "@/lib/http/errors";
import { getPublicOrderByCode } from "@/lib/storefront/service";

export default async function StorefrontOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; orderCode: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug, orderCode } = await params;
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-xl border bg-white p-8 shadow-sm">
          <h1 className="text-lg font-bold">Token requerido</h1>
          <p className="mt-2 text-sm text-slate-600">
            Necesitas el enlace completo de confirmación para consultar este ticket.
          </p>
        </div>
      </div>
    );
  }

  let data;
  try {
    data = await getPublicOrderByCode(slug, orderCode, token);
  } catch (err) {
    if (err instanceof AppError && (err.status === 401 || err.status === 404)) {
      if (err.status === 404) notFound();
      return (
        <div className="flex min-h-screen items-center justify-center p-6 text-center">
          <div className="max-w-md rounded-xl border bg-white p-8 shadow-sm">
            <h1 className="text-lg font-bold">Acceso no autorizado</h1>
            <p className="mt-2 text-sm text-slate-600">{err.message}</p>
          </div>
        </div>
      );
    }
    throw err;
  }

  return (
    <OrderConfirmationClient
      slug={data.tenant.slug}
      storeName={data.tenant.name}
      order={data.order}
      whatsappUrl={data.whatsappUrl}
      whatsappText={data.whatsappText}
    />
  );
}
