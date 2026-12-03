import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/http/errors";
import { getStorefrontCatalog, storefrontQuerySchema } from "@/lib/storefront/service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const filters = storefrontQuerySchema.parse({
      category: request.nextUrl.searchParams.get("category") ?? undefined,
      q: request.nextUrl.searchParams.get("q") ?? undefined,
      featured: request.nextUrl.searchParams.get("featured") ?? undefined,
    });

    const data = await getStorefrontCatalog(slug, filters);
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
