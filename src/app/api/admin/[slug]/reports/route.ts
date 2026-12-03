import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { errorResponse } from "@/lib/http/errors";
import { generateTenantReport, reportQuerySchema } from "@/lib/reports/service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      requiredModule: "REPORTS",
      allowSuspendedRead: true,
    });

    const query = reportQuerySchema.parse({
      period: request.nextUrl.searchParams.get("period") ?? "weekly",
      referenceDate: request.nextUrl.searchParams.get("referenceDate") ?? undefined,
    });

    const report = await generateTenantReport(ctx.tenant, query);
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
