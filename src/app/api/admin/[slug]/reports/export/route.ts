import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { errorResponse } from "@/lib/http/errors";
import {
  buildReportCsv,
  buildReportPdf,
  buildReportXlsx,
  generateTenantReport,
  reportExportQuerySchema,
} from "@/lib/reports/service";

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

    const query = reportExportQuerySchema.parse({
      period: request.nextUrl.searchParams.get("period") ?? "weekly",
      referenceDate: request.nextUrl.searchParams.get("referenceDate") ?? undefined,
      format: request.nextUrl.searchParams.get("format") ?? "csv",
    });

    const report = await generateTenantReport(ctx.tenant, query);
    const filenameBase = `reporte-${ctx.tenant.slug}-${report.period}-${report.range.start}`;

    if (query.format === "csv") {
      const csv = buildReportCsv(report);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filenameBase}.csv"`,
        },
      });
    }

    if (query.format === "xlsx") {
      const xlsx = await buildReportXlsx(report);
      return new NextResponse(new Uint8Array(xlsx), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${filenameBase}.xlsx"`,
        },
      });
    }

    const pdf = await buildReportPdf(ctx.tenant.name, report);
    return new NextResponse(Buffer.from(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filenameBase}.pdf"`,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
