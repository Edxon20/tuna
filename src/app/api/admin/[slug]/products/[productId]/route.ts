import { InventoryReason, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { slugify } from "@/lib/validation/slug";

const patchProductSchema = z.object({
  name: z.string().trim().min(1).max(140).optional(),
  slug: z.string().trim().min(1).max(160).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  primaryMediaAssetId: z.string().uuid().nullable().optional(),
  variants: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        sku: z.string().trim().min(1).max(64),
        name: z.string().trim().min(1).max(120),
        price: z.coerce.number().min(0).max(99999999),
        compareAtPrice: z.coerce.number().min(0).max(99999999).nullable().optional(),
        stock: z.coerce.number().int().min(0).max(999999),
        trackStock: z.boolean().default(true),
        attributes: z.record(z.string(), z.unknown()).default({}),
        isActive: z.boolean().default(true),
      })
    )
    .optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; productId: string }> }
) {
  try {
    const { slug, productId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      allowSuspendedRead: true,
    });

    const product = await prisma.product.findFirst({
      where: { id: productId, tenantId: ctx.tenant.id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        primaryMediaAsset: { select: { id: true, fullUrl: true, thumbUrl: true } },
        variants: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!product) {
      throw new AppError(404, "NOT_FOUND", "Producto no encontrado.");
    }

    return NextResponse.json(
      {
        product: {
          ...product,
          variants: product.variants.map((v) => ({
            ...v,
            price: v.price.toString(),
            compareAtPrice: v.compareAtPrice?.toString() ?? null,
          })),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; productId: string }> }
) {
  try {
    const { slug, productId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchProductSchema.parse(rawBody);

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findFirst({
        where: { id: productId, tenantId: ctx.tenant.id },
        include: { variants: true },
      });

      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Producto no encontrado.");
      }

      if (parsed.variants) {
        const existingMap = new Map(existing.variants.map((v) => [v.id, v]));
        for (const v of parsed.variants) {
          if (v.id && existingMap.has(v.id)) {
            const prev = existingMap.get(v.id)!;
            await tx.productVariant.update({
              where: { id: prev.id },
              data: {
                sku: v.sku,
                name: v.name,
                price: new Prisma.Decimal(v.price).toDecimalPlaces(2),
                compareAtPrice:
                  v.compareAtPrice != null
                    ? new Prisma.Decimal(v.compareAtPrice).toDecimalPlaces(2)
                    : null,
                stock: v.stock,
                trackStock: v.trackStock,
                attributes: v.attributes as Prisma.InputJsonValue,
                isActive: v.isActive,
              },
            });

            if (prev.stock !== v.stock) {
              await tx.inventoryMovement.create({
                data: {
                  tenantId: ctx.tenant.id,
                  variantId: prev.id,
                  delta: v.stock - prev.stock,
                  previousStock: prev.stock,
                  newStock: v.stock,
                  reason: InventoryReason.MANUAL_ADJUST,
                  actorUserId: ctx.user.id,
                },
              });
            }
          } else {
            const createdVariant = await tx.productVariant.create({
              data: {
                tenantId: ctx.tenant.id,
                productId: existing.id,
                sku: v.sku,
                name: v.name,
                price: new Prisma.Decimal(v.price).toDecimalPlaces(2),
                compareAtPrice:
                  v.compareAtPrice != null
                    ? new Prisma.Decimal(v.compareAtPrice).toDecimalPlaces(2)
                    : null,
                stock: v.stock,
                trackStock: v.trackStock,
                attributes: v.attributes as Prisma.InputJsonValue,
                isActive: v.isActive,
              },
            });
            if (v.stock > 0) {
              await tx.inventoryMovement.create({
                data: {
                  tenantId: ctx.tenant.id,
                  variantId: createdVariant.id,
                  delta: v.stock,
                  previousStock: 0,
                  newStock: v.stock,
                  reason: InventoryReason.MANUAL_ADJUST,
                  actorUserId: ctx.user.id,
                },
              });
            }
          }
        }
      }

      return tx.product.update({
        where: { id: existing.id },
        data: {
          ...(parsed.name !== undefined ? { name: parsed.name } : {}),
          ...(parsed.slug !== undefined ? { slug: slugify(parsed.slug) } : {}),
          ...(parsed.categoryId !== undefined ? { categoryId: parsed.categoryId } : {}),
          ...(parsed.description !== undefined ? { description: parsed.description } : {}),
          ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
          ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
          ...(parsed.primaryMediaAssetId !== undefined
            ? { primaryMediaAssetId: parsed.primaryMediaAssetId }
            : {}),
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          primaryMediaAsset: { select: { id: true, fullUrl: true, thumbUrl: true } },
          variants: { orderBy: { createdAt: "asc" } },
        },
      });
    });

    return NextResponse.json(
      {
        product: {
          ...updated,
          variants: updated.variants.map((v) => ({
            ...v,
            price: v.price.toString(),
            compareAtPrice: v.compareAtPrice?.toString() ?? null,
          })),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; productId: string }> }
) {
  try {
    const { slug, productId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
    });

    const product = await prisma.product.findFirst({
      where: { id: productId, tenantId: ctx.tenant.id },
      include: { variants: { select: { id: true } } },
    });

    if (!product) {
      throw new AppError(404, "NOT_FOUND", "Producto no encontrado.");
    }

    const variantIds = product.variants.map((v) => v.id);
    const movementsCount =
      variantIds.length > 0
        ? await prisma.inventoryMovement.count({
            where: { tenantId: ctx.tenant.id, variantId: { in: variantIds } },
          })
        : 0;

    if (movementsCount > 0) {
      await prisma.$transaction([
        prisma.product.update({
          where: { id: product.id },
          data: { isActive: false },
        }),
        prisma.productVariant.updateMany({
          where: { productId: product.id, tenantId: ctx.tenant.id },
          data: { isActive: false },
        }),
      ]);
      return NextResponse.json({ ok: true, mode: "archived" }, { status: 200 });
    }

    await prisma.product.delete({ where: { id: product.id } });
    return NextResponse.json({ ok: true, mode: "deleted" }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
