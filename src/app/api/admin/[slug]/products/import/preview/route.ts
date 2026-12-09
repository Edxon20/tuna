import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import {
  MAX_BULK_IMPORT_BYTES,
  parseCsvToRawRows,
  parseXlsxToRawRows,
  previewBulkImport,
} from "@/lib/catalog/bulk-service";
import { AppError, errorResponse } from "@/lib/http/errors";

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

    const contentType = request.headers.get("content-type") ?? "";
    let rawRows: Array<Record<string, unknown>> = [];

    if (contentType.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        throw new AppError(400, "INVALID_MULTIPART", "Formulario multipart inválido.");
      }

      const file = formData.get("file");
      if (!(file instanceof File)) {
        throw new AppError(400, "INVALID_MULTIPART", "Falta el archivo en el campo 'file'.");
      }
      if (file.size > MAX_BULK_IMPORT_BYTES) {
        throw new AppError(413, "PAYLOAD_TOO_LARGE", "El archivo supera el límite de 5 MB.");
      }

      const lowerName = file.name.toLowerCase();
      if (lowerName.endsWith(".xlsx")) {
        const buf = Buffer.from(await file.arrayBuffer());
        rawRows = await parseXlsxToRawRows(buf);
      } else {
        const text = await file.text();
        if (lowerName.endsWith(".json")) {
          const parsedJson = JSON.parse(text);
          rawRows = Array.isArray(parsedJson) ? parsedJson : parsedJson?.rows ?? [];
        } else {
          rawRows = parseCsvToRawRows(text);
        }
      }
    } else {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        throw new AppError(400, "INVALID_JSON", "JSON inválido.");
      }
      const rows = (body as { rows?: unknown })?.rows;
      if (!Array.isArray(rows)) {
        throw new AppError(422, "VALIDATION_ERROR", "Se esperaba un arreglo 'rows'.");
      }
      rawRows = rows as Array<Record<string, unknown>>;
    }

    const preview = await previewBulkImport(ctx.tenant.id, rawRows);
    return NextResponse.json(preview, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
