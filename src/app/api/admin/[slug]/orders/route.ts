import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { errorResponse } from "@/lib/http/errors";
import { adminOrdersQuerySchema, listTenantOrders } from "@/lib/orders/admin-service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      allowSuspendedRead: true,
    });

    const query = adminOrdersQuerySchema.parse({
      status: request.nextUrl.searchParams.get("status") ?? undefined,
      q: request.nextUrl.searchParams.get("q") ?? undefined,
      sort: request.nextUrl.searchParams.get("sort") ?? "asc",
      page: request.nextUrl.searchParams.get("page") ?? 1,
      limit: request.nextUrl.searchParams.get("limit") ?? 20,
    });

    const result = await listTenantOrders(ctx, query);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
