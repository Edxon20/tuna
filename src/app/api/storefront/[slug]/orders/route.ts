import { NextRequest, NextResponse } from "next/server";
import { AppError, errorResponse } from "@/lib/http/errors";
import { createStorefrontOrder, createStorefrontOrderSchema } from "@/lib/storefront/service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "El cuerpo de la petición no es JSON válido.");
    }

    const parsed = createStorefrontOrderSchema.parse(rawBody);
    const result = await createStorefrontOrder(slug, parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
