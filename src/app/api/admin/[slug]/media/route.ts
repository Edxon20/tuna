import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { MAX_MEDIA_UPLOAD_BYTES, uploadTenantMediaAsset } from "@/lib/media/service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      requiredModule: "MEDIA_LIBRARY",
      allowSuspendedRead: true,
    });

    const assets = await prisma.mediaAsset.findMany({
      where: { tenantId: ctx.tenant.id },
      orderBy: { createdAt: "desc" },
    });

    const usedBytes = Number(ctx.tenant.storageUsedBytes);
    const quotaBytes = Number(ctx.tenant.storageQuotaBytes);

    return NextResponse.json(
      {
        assets,
        quota: {
          usedBytes,
          quotaBytes,
          remainingBytes: Math.max(0, quotaBytes - usedBytes),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      requiredModule: "MEDIA_LIBRARY",
    });

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new AppError(400, "INVALID_MULTIPART", "Debes enviar un formulario multipart válido.");
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError(400, "INVALID_MULTIPART", "Falta el archivo en el campo 'file'.");
    }

    if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
      throw new AppError(
        413,
        "PAYLOAD_TOO_LARGE",
        "El archivo supera el límite máximo permitido de 10 MB."
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await uploadTenantMediaAsset(ctx, {
      originalFilename: file.name || "imagen.webp",
      buffer: Buffer.from(arrayBuffer),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
