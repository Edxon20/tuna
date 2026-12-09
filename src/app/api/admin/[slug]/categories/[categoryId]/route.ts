import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { slugify } from "@/lib/validation/slug";

const patchCategorySchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  slug: z.string().trim().min(1).max(96).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
  mediaAssetId: z.string().uuid().nullable().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; categoryId: string }> }
) {
  try {
    const { slug, categoryId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchCategorySchema.parse(rawBody);
    const existing = await prisma.category.findFirst({
      where: { id: categoryId, tenantId: ctx.tenant.id },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Categoría no encontrada.");
    }

    let imageUrl: string | null | undefined;
    if (parsed.mediaAssetId !== undefined) {
      if (parsed.mediaAssetId === null) {
        imageUrl = null;
      } else {
        const asset = await prisma.mediaAsset.findFirst({
          where: { id: parsed.mediaAssetId, tenantId: ctx.tenant.id },
        });
        if (!asset) {
          throw new AppError(422, "VALIDATION_ERROR", "La imagen no pertenece a esta tienda.");
        }
        imageUrl = asset.thumbUrl;
      }
    }

    const category = await prisma.category.update({
      where: { id: existing.id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.slug !== undefined ? { slug: slugify(parsed.slug) } : {}),
        ...(parsed.sortOrder !== undefined ? { sortOrder: parsed.sortOrder } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.mediaAssetId !== undefined
          ? { mediaAssetId: parsed.mediaAssetId, imageUrl }
          : {}),
      },
    });

    return NextResponse.json({ category }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; categoryId: string }> }
) {
  try {
    const { slug, categoryId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
    });

    const deleted = await prisma.category.deleteMany({
      where: { id: categoryId, tenantId: ctx.tenant.id },
    });
    if (deleted.count === 0) {
      throw new AppError(404, "NOT_FOUND", "Categoría no encontrada.");
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
