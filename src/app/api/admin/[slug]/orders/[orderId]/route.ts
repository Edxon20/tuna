import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { AppError, errorResponse } from "@/lib/http/errors";
import {
  getTenantOrderDetail,
  patchOrderSchema,
  updatePendingOrder,
} from "@/lib/orders/admin-service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  try {
    const { slug, orderId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      allowSuspendedRead: true,
    });

    const result = await getTenantOrderDetail(ctx, orderId);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  try {
    const { slug, orderId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "El cuerpo de la petición no es JSON válido.");
    }

    const parsed = patchOrderSchema.parse(rawBody);
    const result = await updatePendingOrder(ctx, orderId, parsed);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
