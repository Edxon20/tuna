import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { generateOrderReceiptPdf } from "@/lib/orders/pdf";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  try {
    const { slug, orderId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      allowSuspendedRead: true,
    });

    const [order, theme] = await Promise.all([
      prisma.order.findFirst({
        where: { id: orderId, tenantId: ctx.tenant.id },
        include: {
          customer: true,
          items: { orderBy: { createdAt: "asc" } },
        },
      }),
      prisma.storeTheme.findUnique({
        where: { tenantId: ctx.tenant.id },
        select: { contactAddress: true },
      }),
    ]);

    if (!order) {
      throw new AppError(404, "ORDER_NOT_FOUND", "Pedido no encontrado en esta tienda.");
    }
    if (order.status !== "CONFIRMED") {
      throw new AppError(
        409,
        "INVALID_ORDER_TRANSITION",
        "El comprobante PDF solo está disponible para pedidos confirmados."
      );
    }

    const pdfBytes = await generateOrderReceiptPdf({
      storeName: ctx.tenant.name,
      storeSlug: ctx.tenant.slug,
      storePhone: ctx.tenant.whatsappPhone,
      storeAddress: theme?.contactAddress ?? null,
      orderCode: order.orderCode,
      confirmedAt: order.confirmedAt ?? order.updatedAt,
      currency: order.currency,
      secondaryCurrency: order.secondaryCurrency,
      exchangeRateSnapshot: order.exchangeRateSnapshot?.toString() ?? null,
      confirmedSubtotal: order.confirmedSubtotal.toString(),
      deliveryFee: order.deliveryFee.toString(),
      discountAmount: order.discountAmount.toString(),
      totalAmount: order.totalAmount.toString(),
      totalSecondaryAmount: order.totalSecondaryAmount?.toString() ?? null,
      customer: order.customer
        ? {
            name: order.customer.name,
            idType: order.customer.idType,
            idNumber: order.customer.idNumber,
            phone: order.customer.phone,
            address: order.customer.address,
          }
        : null,
      items: order.items.map((i) => ({
        productNameSnapshot: i.productNameSnapshot,
        variantNameSnapshot: i.variantNameSnapshot,
        confirmedQty: i.confirmedQty,
        unitPriceSnapshot: i.unitPriceSnapshot.toString(),
        lineTotal: i.lineTotal.toString(),
      })),
    });

    const download = request.nextUrl.searchParams.get("download") === "1";
    const safeCode = order.orderCode.replace(/[^0-9a-zA-Z_-]/g, "");

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="comprobante-${safeCode}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
