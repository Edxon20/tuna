import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/http/errors";
import { getPublicOrderByCode, publicOrderTokenQuerySchema } from "@/lib/storefront/service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string; orderCode: string }> }
) {
  try {
    const { slug, orderCode } = await context.params;
    const { token } = publicOrderTokenQuerySchema.parse({
      token: request.nextUrl.searchParams.get("token") ?? "",
    });

    const result = await getPublicOrderByCode(slug, orderCode, token);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
