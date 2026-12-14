import crypto from "node:crypto";
import { OrderExchangeRateSource, OrderStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { resolveTenantContext } from "@/lib/auth/guards";
import { resolveEffectiveRateForTenant } from "@/lib/currency/bcv";
import { convertUsdToVes } from "@/lib/currency/format";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/http/errors";
import { buildWhatsappMessageText, buildWhatsappUrl } from "@/lib/orders/whatsapp";

export const storefrontQuerySchema = z.object({
  category: z.string().trim().max(96).optional(),
  q: z.string().trim().max(80).optional(),
  featured: z.enum(["true"]).optional(),
});

export const createStorefrontOrderSchema = z.object({
  guestName: z.string().trim().max(140).optional().or(z.literal("")),
  guestPhone: z.string().trim().max(30).optional().or(z.literal("")),
  guestNote: z.string().trim().max(500).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid("Identificador de variante inválido."),
        qty: z.number().int().min(1).max(999),
      })
    )
    .min(1, "El carrito debe contener al menos un producto.")
    .max(100),
});

export const publicOrderTokenQuerySchema = z.object({
  token: z.string().regex(/^[0-9a-f]{32}$/i, "Token de consulta inválido."),
});

export function formatOrderCode(orderNumber: number): string {
  return `#${String(orderNumber).padStart(4, "0")}`;
}

export async function getStorefrontCatalog(
  slug: string,
  filters: z.infer<typeof storefrontQuerySchema> = {},
  options: { allowMaintenancePreview?: boolean } = {}
) {
  const { tenant, isOperationalBlocked } = await resolveTenantContext(slug, {
    allowBlocked: Boolean(options.allowMaintenancePreview),
  });
  const isMaintenanceMode = Boolean(options.allowMaintenancePreview && isOperationalBlocked);

  const [theme, exchangeRate, categories, products] = await Promise.all([
    prisma.storeTheme.findUnique({ where: { tenantId: tenant.id } }),
    resolveEffectiveRateForTenant(tenant),
    prisma.category.findMany({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.product.findMany({
      where: {
        tenantId: tenant.id,
        isActive: true,
        ...(filters.featured === "true" ? { isFeatured: true } : {}),
        ...(filters.category
          ? { category: { slug: filters.category, tenantId: tenant.id } }
          : {}),
        ...(filters.q
          ? {
              OR: [
                { name: { contains: filters.q, mode: "insensitive" } },
                { description: { contains: filters.q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        primaryMediaAsset: { select: { id: true, fullUrl: true, thumbUrl: true } },
        variants: {
          where: { tenantId: tenant.id, isActive: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  return {
    ...(isMaintenanceMode ? {} : {}),
    isMaintenanceMode,
    tenant: {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      country: tenant.country,
      currency: tenant.currency,
      secondaryCurrency: tenant.secondaryCurrency,
      rubro: tenant.rubro,
      whatsappPhone: tenant.whatsappPhone,
      whatsappMessageMode: tenant.whatsappMessageMode,
      useManualExchangeRate: tenant.useManualExchangeRate,
    },
    theme,
    exchangeRate,
    categories,
    products: (isMaintenanceMode ? products.slice(0, 5) : products).map((p) => ({
      ...p,
      variants: p.variants.map((v) => ({
        ...v,
        price: v.price.toString(),
        compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
      })),
    })),
  };
}

export async function getStorefrontProductDetail(slug: string, productSlug: string) {
  const { tenant } = await resolveTenantContext(slug, { allowBlocked: false });

  const [theme, exchangeRate, product] = await Promise.all([
    prisma.storeTheme.findUnique({ where: { tenantId: tenant.id } }),
    resolveEffectiveRateForTenant(tenant),
    prisma.product.findFirst({
      where: {
        tenantId: tenant.id,
        slug: productSlug.trim().toLowerCase(),
        isActive: true,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        primaryMediaAsset: { select: { id: true, fullUrl: true, thumbUrl: true } },
        variants: {
          where: { tenantId: tenant.id, isActive: true },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
  ]);

  if (!product) {
    throw new AppError(404, "NOT_FOUND", "Producto no encontrado.");
  }

  return {
    tenant: {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      country: tenant.country,
      currency: tenant.currency,
      secondaryCurrency: tenant.secondaryCurrency,
      whatsappPhone: tenant.whatsappPhone,
    },
    theme,
    exchangeRate,
    product: {
      ...product,
      variants: product.variants.map((v) => ({
        ...v,
        price: v.price.toString(),
        compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
      })),
    },
  };
}

export async function createStorefrontOrder(
  slug: string,
  input: z.infer<typeof createStorefrontOrderSchema>
) {
  const { tenant } = await resolveTenantContext(slug, { allowBlocked: false });

  // Merge duplicate variantIds in cart
  const mergedItems = new Map<string, number>();
  for (const item of input.items) {
    mergedItems.set(item.variantId, (mergedItems.get(item.variantId) ?? 0) + item.qty);
  }
  const variantIds = Array.from(mergedItems.keys());

  const variants = await prisma.productVariant.findMany({
    where: {
      tenantId: tenant.id,
      id: { in: variantIds },
      isActive: true,
      product: { isActive: true, tenantId: tenant.id },
    },
    include: {
      product: { select: { id: true, name: true } },
    },
  });

  if (variants.length !== variantIds.length) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      "Uno o más productos seleccionados ya no están disponibles en esta tienda."
    );
  }

  const effectiveRate = await resolveEffectiveRateForTenant(tenant);
  const rateSnapshot = effectiveRate ? effectiveRate.rate : null;
  const rateSource: OrderExchangeRateSource | null = effectiveRate
    ? effectiveRate.source
    : null;

  let subtotalDecimal = new Prisma.Decimal(0);
  const itemsToCreate = variants.map((variant) => {
    const qty = mergedItems.get(variant.id)!;
    const unitPrice = new Prisma.Decimal(variant.price);
    const lineTotal = unitPrice.mul(qty).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
    subtotalDecimal = subtotalDecimal.add(lineTotal);

    return {
      tenantId: tenant.id,
      productId: variant.productId,
      variantId: variant.id,
      productNameSnapshot: variant.product.name,
      variantNameSnapshot: variant.name,
      skuSnapshot: variant.sku,
      attributesSnapshot: variant.attributes ?? {},
      unitPriceSnapshot: unitPrice.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
      requestedQty: qty,
      confirmedQty: qty,
      lineTotal,
    };
  });

  const subtotalStr = subtotalDecimal.toFixed(2);
  const secondaryTotalStr =
    tenant.currency === "USD" && tenant.secondaryCurrency === "VES" && rateSnapshot
      ? convertUsdToVes(subtotalStr, rateSnapshot).toFixed(2)
      : null;

  const publicToken = crypto.randomBytes(16).toString("hex");
  const guestName = input.guestName?.trim() || null;
  const guestPhone = input.guestPhone?.trim() || null;
  const guestNote = input.guestNote?.trim() || null;

  const createdOrder = await prisma.$transaction(async (tx) => {
    const updatedTenant = await tx.tenant.update({
      where: { id: tenant.id },
      data: { nextOrderSeq: { increment: 1 } },
      select: { nextOrderSeq: true },
    });

    const orderNumber = updatedTenant.nextOrderSeq - 1;
    const orderCode = formatOrderCode(orderNumber);

    return tx.order.create({
      data: {
        tenantId: tenant.id,
        orderNumber,
        orderCode,
        publicToken,
        status: OrderStatus.PENDING_CONFIRMATION,
        guestName,
        guestPhone,
        guestNote,
        currency: tenant.currency,
        secondaryCurrency: tenant.secondaryCurrency,
        exchangeRateSnapshot: rateSnapshot ? new Prisma.Decimal(rateSnapshot) : null,
        exchangeRateSource: rateSource,
        requestedSubtotal: new Prisma.Decimal(subtotalStr),
        confirmedSubtotal: new Prisma.Decimal(subtotalStr),
        deliveryFee: new Prisma.Decimal("0.00"),
        discountAmount: new Prisma.Decimal("0.00"),
        totalAmount: new Prisma.Decimal(subtotalStr),
        totalSecondaryAmount: secondaryTotalStr ? new Prisma.Decimal(secondaryTotalStr) : null,
        items: {
          create: itemsToCreate,
        },
      },
      include: {
        items: true,
      },
    });
  });

  const whatsappInput = {
    storeName: tenant.name,
    whatsappPhone: tenant.whatsappPhone,
    mode: tenant.whatsappMessageMode,
    orderCode: createdOrder.orderCode,
    guestName: createdOrder.guestName,
    guestPhone: createdOrder.guestPhone,
    guestNote: createdOrder.guestNote,
    currency: createdOrder.currency,
    secondaryCurrency: createdOrder.secondaryCurrency,
    totalAmount: createdOrder.totalAmount.toString(),
    totalSecondaryAmount: createdOrder.totalSecondaryAmount?.toString() ?? null,
    items: createdOrder.items.map((item) => ({
      productName: item.productNameSnapshot,
      variantName: item.variantNameSnapshot,
      qty: item.requestedQty,
      unitPrice: item.unitPriceSnapshot.toString(),
      lineTotal: item.lineTotal.toString(),
    })),
  };

  const whatsappUrl = buildWhatsappUrl(whatsappInput);
  const publicStatusUrl = `/${tenant.slug}/pedido/${encodeURIComponent(
    createdOrder.orderCode
  )}?token=${createdOrder.publicToken}`;

  return {
    order: {
      id: createdOrder.id,
      orderCode: createdOrder.orderCode,
      publicToken: createdOrder.publicToken,
      status: createdOrder.status,
      currency: createdOrder.currency,
      secondaryCurrency: createdOrder.secondaryCurrency,
      exchangeRateSnapshot: createdOrder.exchangeRateSnapshot?.toString() ?? null,
      exchangeRateSource: createdOrder.exchangeRateSource,
      totalAmount: createdOrder.totalAmount.toString(),
      totalSecondaryAmount: createdOrder.totalSecondaryAmount?.toString() ?? null,
      createdAt: createdOrder.createdAt.toISOString(),
    },
    whatsappUrl,
    whatsappText: buildWhatsappMessageText(whatsappInput),
    publicStatusUrl,
  };
}

export async function getPublicOrderByCode(
  slug: string,
  rawOrderCode: string,
  token: string
) {
  const { tenant } = await resolveTenantContext(slug, { allowBlocked: false });

  const decodedCode = decodeURIComponent(rawOrderCode).trim().toUpperCase();
  const normalizedCode = decodedCode.startsWith("#") ? decodedCode : `#${decodedCode}`;

  const order = await prisma.order.findFirst({
    where: {
      tenantId: tenant.id,
      orderCode: normalizedCode,
    },
    include: {
      items: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) {
    throw new AppError(404, "ORDER_NOT_FOUND", "Pedido no encontrado.");
  }

  const providedBuf = Buffer.from(token.toLowerCase(), "utf8");
  const expectedBuf = Buffer.from(order.publicToken.toLowerCase(), "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AppError(401, "INVALID_TOKEN", "Token de pedido inválido.");
  }

  const whatsappInput = {
    storeName: tenant.name,
    whatsappPhone: tenant.whatsappPhone,
    mode: tenant.whatsappMessageMode,
    orderCode: order.orderCode,
    guestName: order.guestName,
    guestPhone: order.guestPhone,
    guestNote: order.guestNote,
    currency: order.currency,
    secondaryCurrency: order.secondaryCurrency,
    totalAmount: order.totalAmount.toString(),
    totalSecondaryAmount: order.totalSecondaryAmount?.toString() ?? null,
    items: order.items.map((item) => ({
      productName: item.productNameSnapshot,
      variantName: item.variantNameSnapshot,
      qty: item.confirmedQty,
      unitPrice: item.unitPriceSnapshot.toString(),
      lineTotal: item.lineTotal.toString(),
    })),
  };

  return {
    tenant: {
      slug: tenant.slug,
      name: tenant.name,
      currency: tenant.currency,
      secondaryCurrency: tenant.secondaryCurrency,
      whatsappPhone: tenant.whatsappPhone,
    },
    order: {
      id: order.id,
      orderCode: order.orderCode,
      status: order.status,
      guestName: order.guestName,
      guestPhone: order.guestPhone,
      guestNote: order.guestNote,
      currency: order.currency,
      secondaryCurrency: order.secondaryCurrency,
      exchangeRateSnapshot: order.exchangeRateSnapshot?.toString() ?? null,
      exchangeRateSource: order.exchangeRateSource,
      confirmedSubtotal: order.confirmedSubtotal.toString(),
      deliveryFee: order.deliveryFee.toString(),
      discountAmount: order.discountAmount.toString(),
      totalAmount: order.totalAmount.toString(),
      totalSecondaryAmount: order.totalSecondaryAmount?.toString() ?? null,
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((item) => ({
        id: item.id,
        productNameSnapshot: item.productNameSnapshot,
        variantNameSnapshot: item.variantNameSnapshot,
        skuSnapshot: item.skuSnapshot,
        unitPriceSnapshot: item.unitPriceSnapshot.toString(),
        requestedQty: item.requestedQty,
        confirmedQty: item.confirmedQty,
        lineTotal: item.lineTotal.toString(),
      })),
    },
    whatsappUrl: buildWhatsappUrl(whatsappInput),
    whatsappText: buildWhatsappMessageText(whatsappInput),
  };
}
