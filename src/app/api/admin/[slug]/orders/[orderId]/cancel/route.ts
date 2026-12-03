import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { AppError, errorResponse } from "@/lib/http/errors";
import { cancelOrderSchema, cancelTenantOrder } from "@/lib/orders/admin-service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  try {
    const { slug, orderId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
    });

    let rawBody: unknown = {};
    try {
      const text = await request.text();
      if (text) rawBody = JSON.parse(text);
    } catch {
      throw new AppError(400, "INVALID_JSON", "El cuerpo de la petición no es JSON válido.");
    }

    const parsed = cancelOrderSchema.parse(rawBody);
    const result = await cancelTenantOrder(ctx, orderId, parsed.reason);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
