import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { slugify } from "@/lib/validation/slug";

const variantInputSchema = z.object({
  sku: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  price: z.coerce.number().min(0).max(99999999),
  compareAtPrice: z.coerce.number().min(0).max(99999999).nullable().optional(),
  stock: z.coerce.number().int().min(0).max(999999).default(0),
  trackStock: z.boolean().default(true),
  attributes: z.record(z.string(), z.unknown()).default({}),
  isActive: z.boolean().default(true),
});

const createProductSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(140),
  slug: z.string().trim().max(160).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  primaryMediaAssetId: z.string().uuid().nullable().optional(),
  variants: z.array(variantInputSchema).min(1, "Debe incluir al menos una variante."),
});

const listProductsQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  categoryId: z.string().uuid().optional(),
  isActive: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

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

    const query = listProductsQuerySchema.parse({
      q: request.nextUrl.searchParams.get("q") ?? undefined,
      categoryId: request.nextUrl.searchParams.get("categoryId") ?? undefined,
      isActive: request.nextUrl.searchParams.get("isActive") ?? undefined,
      page: request.nextUrl.searchParams.get("page") ?? 1,
      limit: request.nextUrl.searchParams.get("limit") ?? 25,
    });

    const where: Prisma.ProductWhereInput = {
      tenantId: ctx.tenant.id,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive === "true" } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" } },
              { variants: { some: { sku: { contains: query.q, mode: "insensitive" } } } },
            ],
          }
        : {}),
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          primaryMediaAsset: { select: { id: true, fullUrl: true, thumbUrl: true } },
          variants: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json(
      {
        products: products.map((p) => ({
          ...p,
          variants: p.variants.map((v) => ({
            ...v,
            price: v.price.toString(),
            compareAtPrice: v.compareAtPrice?.toString() ?? null,
          })),
        })),
        pagination: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / query.limit)),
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
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = createProductSchema.parse(rawBody);
    const prodSlug = parsed.slug ? slugify(parsed.slug) : slugify(parsed.name);
    if (!prodSlug) {
      throw new AppError(422, "VALIDATION_ERROR", "No se pudo generar un slug válido.");
    }

    if (parsed.categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: parsed.categoryId, tenantId: ctx.tenant.id },
      });
      if (!cat) {
        throw new AppError(422, "VALIDATION_ERROR", "Categoría inválida.");
      }
    }

    if (parsed.primaryMediaAssetId) {
      const asset = await prisma.mediaAsset.findFirst({
        where: { id: parsed.primaryMediaAssetId, tenantId: ctx.tenant.id },
      });
      if (!asset) {
        throw new AppError(422, "VALIDATION_ERROR", "La imagen seleccionada no pertenece a la tienda.");
      }
    }

    const product = await prisma.product.create({
      data: {
        tenantId: ctx.tenant.id,
        categoryId: parsed.categoryId ?? null,
        name: parsed.name,
        slug: prodSlug,
        description: parsed.description ?? null,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        primaryMediaAssetId: parsed.primaryMediaAssetId ?? null,
        variants: {
          create: parsed.variants.map((v) => ({
            tenantId: ctx.tenant.id,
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
          })),
        },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        primaryMediaAsset: { select: { id: true, fullUrl: true, thumbUrl: true } },
        variants: true,
      },
    });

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
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const target = String(err.meta?.target ?? "");
      if (target.includes("sku")) {
        return errorResponse(new AppError(409, "DUPLICATE_SKU", "Ya existe un producto con ese SKU."));
      }
    }
    return errorResponse(err);
  }
}
