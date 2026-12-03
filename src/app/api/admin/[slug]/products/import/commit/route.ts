import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import {
  bulkProductRowSchema,
  commitBulkImport,
  MAX_BULK_IMPORT_ROWS,
} from "@/lib/catalog/bulk-service";
import { AppError, errorResponse } from "@/lib/http/errors";

const commitBodySchema = z.object({
  rows: z.array(bulkProductRowSchema).min(1).max(MAX_BULK_IMPORT_ROWS),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      requiredModule: "BULK_IMPORT",
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = commitBodySchema.parse(rawBody);
    const result = await commitBulkImport(ctx, parsed.rows);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
