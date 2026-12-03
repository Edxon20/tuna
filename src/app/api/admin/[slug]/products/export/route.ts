import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { exportTenantProducts } from "@/lib/catalog/bulk-service";
import { errorResponse } from "@/lib/http/errors";

const exportQuerySchema = z.object({
  format: z.enum(["csv", "json"]).default("csv"),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      requiredModule: "BULK_IMPORT",
      allowSuspendedRead: true,
    });

    const { format } = exportQuerySchema.parse({
      format: request.nextUrl.searchParams.get("format") ?? "csv",
    });

    const exported = await exportTenantProducts(ctx.tenant.id, format);

    if (exported.format === "json") {
      return NextResponse.json({ rows: exported.rows }, { status: 200 });
    }

    return new NextResponse(exported.csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="productos-${ctx.tenant.slug}.csv"`,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
