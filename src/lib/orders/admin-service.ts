import { Country, IdType, InventoryReason, OrderStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { writeAuditLog } from "@/lib/auth/audit";
import { TenantAccessContext } from "@/lib/auth/guards";
import { isIdTypeAllowedForCountry } from "@/lib/currency/countries";
import { convertUsdToVes } from "@/lib/currency/format";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/http/errors";
import { buildWhatsappMessageText, buildWhatsappUrl } from "@/lib/orders/whatsapp";

export const adminOrdersQuerySchema = z.object({
  status: z.enum(["PENDING_CONFIRMATION", "CONFIRMED", "CANCELLED"]).optional(),
  q: z.string().trim().max(80).optional(),
  sort: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const patchOrderSchema = z.object({
  guestName: z.string().trim().max(140).nullable().optional(),
  guestPhone: z.string().trim().max(30).nullable().optional(),
  guestNote: z.string().trim().max(500).nullable().optional(),
  deliveryFee: z.coerce.number().min(0).max(9999999).optional(),
  discountAmount: z.coerce.number().min(0).max(9999999).optional(),
  items: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        variantId: z.string().uuid().nullable().optional(),
        customProductName: z.string().trim().min(1).max(140).optional(),
        customUnitPrice: z.coerce.number().min(0).max(9999999).optional(),
        confirmedQty: z.number().int().min(0).max(9999),
      })
    )
    .min(1)
    .optional(),
});

export const confirmOrderSchema = z.object({
  customer: z.object({
    existingCustomerId: z.string().uuid().optional(),
    firstName: z.string().trim().min(2, "El nombre es obligatorio.").max(80).optional(),
    lastName: z.string().trim().min(2, "El apellido es obligatorio.").max(80).optional(),
    name: z.string().trim().min(2, "El nombre del cliente es obligatorio.").max(140).optional(),
    idType: z
      .enum(["CEDULA", "RIF", "RFC", "CURP", "PASAPORTE", "OTHER"])
      .nullable()
      .optional(),
    idNumber: z.string().trim().max(40).nullable().optional(),
    phone: z.string().trim().max(30).nullable().optional(),
    email: z.string().trim().email().nullable().optional().or(z.literal("")),
    address: z.string().trim().max(500).nullable().optional(),
  }),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

function serializeOrder(order: {
  id: string;
  tenantId: string;
  orderNumber: number;
  orderCode: string;
  status: OrderStatus;
  customerId: string | null;
  guestName: string | null;
  guestPhone: string | null;
  guestNote: string | null;
  currency: "MXN" | "USD" | "VES";
  secondaryCurrency: "MXN" | "USD" | "VES" | null;
  exchangeRateSnapshot: Prisma.Decimal | null;
  exchangeRateSource: string | null;
  requestedSubtotal: Prisma.Decimal;
  confirmedSubtotal: Prisma.Decimal;
  deliveryFee: Prisma.Decimal;
  discountAmount: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  totalSecondaryAmount: Prisma.Decimal | null;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  customer?: {
    id: string;
    name: string;
    idType: IdType | null;
    idNumber: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
  } | null;
  items?: Array<{
    id: string;
    productId: string | null;
    variantId: string | null;
    productNameSnapshot: string;
    variantNameSnapshot: string;
    skuSnapshot: string;
    unitPriceSnapshot: Prisma.Decimal;
    requestedQty: number;
    confirmedQty: number;
    lineTotal: Prisma.Decimal;
  }>;
}) {
  return {
    ...order,
    exchangeRateSnapshot: order.exchangeRateSnapshot?.toString() ?? null,
    requestedSubtotal: order.requestedSubtotal.toString(),
    confirmedSubtotal: order.confirmedSubtotal.toString(),
    deliveryFee: order.deliveryFee.toString(),
    discountAmount: order.discountAmount.toString(),
    totalAmount: order.totalAmount.toString(),
    totalSecondaryAmount: order.totalSecondaryAmount?.toString() ?? null,
    confirmedAt: order.confirmedAt?.toISOString() ?? null,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: order.items?.map((i) => ({
      ...i,
      unitPriceSnapshot: i.unitPriceSnapshot.toString(),
      lineTotal: i.lineTotal.toString(),
    })),
  };
}

export async function listTenantOrders(
  ctx: TenantAccessContext,
  query: z.infer<typeof adminOrdersQuerySchema>
) {
  const where: Prisma.OrderWhereInput = {
    tenantId: ctx.tenant.id,
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { orderCode: { contains: query.q, mode: "insensitive" } },
            { guestName: { contains: query.q, mode: "insensitive" } },
            { guestPhone: { contains: query.q, mode: "insensitive" } },
            { customer: { name: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [orders, total, pendingCount, confirmedCount, cancelledCount] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            idType: true,
            idNumber: true,
            phone: true,
            email: true,
            address: true,
          },
        },
        items: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: query.sort },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.order.count({ where }),
    prisma.order.count({ where: { tenantId: ctx.tenant.id, status: "PENDING_CONFIRMATION" } }),
    prisma.order.count({ where: { tenantId: ctx.tenant.id, status: "CONFIRMED" } }),
    prisma.order.count({ where: { tenantId: ctx.tenant.id, status: "CANCELLED" } }),
  ]);

  return {
    orders: orders.map(serializeOrder),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
    countsByStatus: {
      PENDING_CONFIRMATION: pendingCount,
      CONFIRMED: confirmedCount,
      CANCELLED: cancelledCount,
    },
  };
}

export async function getTenantOrderDetail(ctx: TenantAccessContext, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, tenantId: ctx.tenant.id },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          idType: true,
          idNumber: true,
          phone: true,
          email: true,
          address: true,
        },
      },
      items: { orderBy: { createdAt: "asc" } },
      inventoryMovements: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    throw new AppError(404, "ORDER_NOT_FOUND", "Pedido no encontrado en esta tienda.");
  }

  const whatsappInput = {
    storeName: ctx.tenant.name,
    whatsappPhone: order.guestPhone || ctx.tenant.whatsappPhone,
    mode: ctx.tenant.whatsappMessageMode,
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
    order: serializeOrder(order),
    inventoryMovements: order.inventoryMovements,
    whatsappReplyText: buildWhatsappMessageText(whatsappInput),
    whatsappReplyUrl: buildWhatsappUrl(whatsappInput),
  };
}

export async function updatePendingOrder(
  ctx: TenantAccessContext,
  orderId: string,
  input: z.infer<typeof patchOrderSchema>
) {
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, tenantId: ctx.tenant.id },
      include: { items: true },
    });

    if (!order) {
      throw new AppError(404, "ORDER_NOT_FOUND", "Pedido no encontrado en esta tienda.");
    }
    if (order.status !== "PENDING_CONFIRMATION") {
      throw new AppError(
        409,
        "INVALID_ORDER_TRANSITION",
        "Solo puedes editar pedidos en estado Pendiente por confirmar."
      );
    }

    if (input.items) {
      const existingById = new Map(order.items.map((i) => [i.id, i]));
      const keptIds = new Set<string>();

      for (const line of input.items) {
        if (line.id) {
          const existing = existingById.get(line.id);
          if (!existing) {
            throw new AppError(422, "VALIDATION_ERROR", "Línea de pedido inválida.");
          }
          keptIds.add(line.id);
          const newLineTotal = new Prisma.Decimal(existing.unitPriceSnapshot)
            .mul(line.confirmedQty)
            .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

          await tx.orderItem.update({
            where: { id: existing.id },
            data: {
              confirmedQty: line.confirmedQty,
              lineTotal: newLineTotal,
            },
          });
        } else if (line.variantId) {
          const variant = await tx.productVariant.findFirst({
            where: { id: line.variantId, tenantId: ctx.tenant.id },
            include: { product: { select: { id: true, name: true } } },
          });
          if (!variant) {
            throw new AppError(422, "VALIDATION_ERROR", "La variante agregada no pertenece a esta tienda.");
          }
          const unitPrice = new Prisma.Decimal(variant.price).toDecimalPlaces(2);
          const newLineTotal = unitPrice.mul(line.confirmedQty).toDecimalPlaces(2);
          const createdItem = await tx.orderItem.create({
            data: {
              tenantId: ctx.tenant.id,
              orderId: order.id,
              productId: variant.productId,
              variantId: variant.id,
              productNameSnapshot: variant.product.name,
              variantNameSnapshot: variant.name,
              skuSnapshot: variant.sku,
              attributesSnapshot: variant.attributes ?? {},
              unitPriceSnapshot: unitPrice,
              requestedQty: 0,
              confirmedQty: line.confirmedQty,
              lineTotal: newLineTotal,
            },
          });
          keptIds.add(createdItem.id);
        } else if (line.customProductName && line.customUnitPrice !== undefined) {
          const unitPrice = new Prisma.Decimal(line.customUnitPrice).toDecimalPlaces(2);
          const newLineTotal = unitPrice.mul(line.confirmedQty).toDecimalPlaces(2);
          const createdItem = await tx.orderItem.create({
            data: {
              tenantId: ctx.tenant.id,
              orderId: order.id,
              productNameSnapshot: line.customProductName,
              variantNameSnapshot: "Personalizado",
              skuSnapshot: "CUSTOM",
              unitPriceSnapshot: unitPrice,
              requestedQty: 0,
              confirmedQty: line.confirmedQty,
              lineTotal: newLineTotal,
            },
          });
          keptIds.add(createdItem.id);
        } else {
          throw new AppError(422, "VALIDATION_ERROR", "Ítem de pedido incompleto.");
        }
      }

      // Remove items created manually (requestedQty === 0) that were omitted
      for (const existing of order.items) {
        if (!keptIds.has(existing.id) && existing.requestedQty === 0) {
          await tx.orderItem.delete({ where: { id: existing.id } });
        }
      }
    }

    const refreshedItems = await tx.orderItem.findMany({
      where: { orderId: order.id, tenantId: ctx.tenant.id },
      orderBy: { createdAt: "asc" },
    });

    let confirmedSubtotal = new Prisma.Decimal(0);
    for (const item of refreshedItems) {
      confirmedSubtotal = confirmedSubtotal.add(item.lineTotal);
    }

    const deliveryFee =
      input.deliveryFee !== undefined
        ? new Prisma.Decimal(input.deliveryFee).toDecimalPlaces(2)
        : order.deliveryFee;
    const discountAmount =
      input.discountAmount !== undefined
        ? new Prisma.Decimal(input.discountAmount).toDecimalPlaces(2)
        : order.discountAmount;

    const rawTotal = confirmedSubtotal.add(deliveryFee).sub(discountAmount);
    const totalAmount = rawTotal.lt(0) ? new Prisma.Decimal("0.00") : rawTotal.toDecimalPlaces(2);

    const totalSecondaryAmount =
      order.currency === "USD" &&
      order.secondaryCurrency === "VES" &&
      order.exchangeRateSnapshot
        ? new Prisma.Decimal(
            convertUsdToVes(totalAmount.toString(), order.exchangeRateSnapshot.toString())
          )
        : null;

    return tx.order.update({
      where: { id: order.id },
      data: {
        ...(input.guestName !== undefined ? { guestName: input.guestName } : {}),
        ...(input.guestPhone !== undefined ? { guestPhone: input.guestPhone } : {}),
        ...(input.guestNote !== undefined ? { guestNote: input.guestNote } : {}),
        confirmedSubtotal,
        deliveryFee,
        discountAmount,
        totalAmount,
        totalSecondaryAmount,
      },
      include: {
        customer: true,
        items: { orderBy: { createdAt: "asc" } },
      },
    });
  });

  return { order: serializeOrder(updated) };
}

export async function confirmTenantOrder(
  ctx: TenantAccessContext,
  orderId: string,
  input: z.infer<typeof confirmOrderSchema>
) {
  if (
    input.customer.idType &&
    !isIdTypeAllowedForCountry(ctx.tenant.country as Country, input.customer.idType)
  ) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      `El tipo de documento ${input.customer.idType} no corresponde al país ${ctx.tenant.country}.`
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, tenantId: ctx.tenant.id },
      include: { items: true },
    });

    if (!order) {
      throw new AppError(404, "ORDER_NOT_FOUND", "Pedido no encontrado en esta tienda.");
    }
    if (order.status !== "PENDING_CONFIRMATION") {
      throw new AppError(
        409,
        "INVALID_ORDER_TRANSITION",
        "Este pedido ya fue procesado o cancelado."
      );
    }

    const totalConfirmedQty = order.items.reduce((acc, item) => acc + item.confirmedQty, 0);
    if (totalConfirmedQty <= 0) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        "No puedes confirmar un pedido con 0 unidades confirmadas."
      );
    }

    const resolvedFirstName = input.customer.firstName?.trim() || null;
    const resolvedLastName = input.customer.lastName?.trim() || null;
    const resolvedFullName =
      resolvedFirstName && resolvedLastName
        ? `${resolvedFirstName} ${resolvedLastName}`
        : input.customer.name?.trim() || "Cliente";

    let customerId: string;
    if (input.customer.existingCustomerId) {
      const existingCustomer = await tx.customer.findFirst({
        where: { id: input.customer.existingCustomerId, tenantId: ctx.tenant.id },
      });
      if (!existingCustomer) {
        throw new AppError(404, "NOT_FOUND", "El cliente seleccionado no pertenece a esta tienda.");
      }
      const updatedCustomer = await tx.customer.update({
        where: { id: existingCustomer.id },
        data: {
          ...(resolvedFirstName ? { firstName: resolvedFirstName } : {}),
          ...(resolvedLastName ? { lastName: resolvedLastName } : {}),
          name: resolvedFullName,
          idType: input.customer.idType ?? existingCustomer.idType,
          idNumber: input.customer.idNumber ?? existingCustomer.idNumber,
          phone: input.customer.phone ?? existingCustomer.phone,
          email: input.customer.email || existingCustomer.email,
          address: input.customer.address ?? existingCustomer.address,
        },
      });
      customerId = updatedCustomer.id;
    } else {
      const createdCustomer = await tx.customer.create({
        data: {
          tenantId: ctx.tenant.id,
          firstName: resolvedFirstName,
          lastName: resolvedLastName,
          name: resolvedFullName,
          idType: input.customer.idType ?? null,
          idNumber: input.customer.idNumber ?? null,
          phone: input.customer.phone ?? order.guestPhone ?? null,
          email: input.customer.email || null,
          address: input.customer.address ?? null,
        },
      });
      customerId = createdCustomer.id;
    }

    for (const item of order.items) {
      if (!item.variantId || item.confirmedQty <= 0) continue;

      const variant = await tx.productVariant.findFirst({
        where: { id: item.variantId, tenantId: ctx.tenant.id },
      });

      if (!variant) continue;

      if (variant.trackStock) {
        const decremented = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            tenantId: ctx.tenant.id,
            stock: { gte: item.confirmedQty },
          },
          data: {
            stock: { decrement: item.confirmedQty },
          },
        });

        if (decremented.count === 0) {
          throw new AppError(
            409,
            "INSUFFICIENT_STOCK",
            `Stock insuficiente para ${item.productNameSnapshot} (${item.variantNameSnapshot}).`
          );
        }

        await tx.inventoryMovement.create({
          data: {
            tenantId: ctx.tenant.id,
            variantId: variant.id,
            orderId: order.id,
            delta: -item.confirmedQty,
            previousStock: variant.stock,
            newStock: variant.stock - item.confirmedQty,
            reason: InventoryReason.ORDER_CONFIRM,
            actorUserId: ctx.user.id,
          },
        });
      }
    }

    const confirmedOrder = await tx.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.CONFIRMED,
        customerId,
        confirmedAt: new Date(),
      },
      include: {
        customer: true,
        items: { orderBy: { createdAt: "asc" } },
      },
    });

    return confirmedOrder;
  });

  await writeAuditLog(prisma, {
    tenantId: ctx.tenant.id,
    actorUserId: ctx.user.id,
    impersonatedByUserId: ctx.impersonatedBy,
    action: "ORDER_CONFIRMED",
    entityType: "Order",
    entityId: result.id,
    metadata: {
      orderCode: result.orderCode,
      totalAmount: result.totalAmount.toString(),
    },
  });

  return {
    order: serializeOrder(result),
    customer: result.customer,
    pdfUrl: `/api/admin/${ctx.tenant.slug}/orders/${result.id}/pdf`,
  };
}

export async function cancelTenantOrder(
  ctx: TenantAccessContext,
  orderId: string,
  reason?: string
) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, tenantId: ctx.tenant.id },
  });

  if (!order) {
    throw new AppError(404, "ORDER_NOT_FOUND", "Pedido no encontrado en esta tienda.");
  }
  if (order.status !== "PENDING_CONFIRMATION") {
    throw new AppError(
      409,
      "INVALID_ORDER_TRANSITION",
      "Solo puedes cancelar pedidos pendientes por confirmar."
    );
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: OrderStatus.CANCELLED,
      cancelledAt: new Date(),
      guestNote: reason ? [order.guestNote, `Cancelado: ${reason}`].filter(Boolean).join(" | ") : order.guestNote,
    },
  });

  return { order: serializeOrder(updated) };
}
