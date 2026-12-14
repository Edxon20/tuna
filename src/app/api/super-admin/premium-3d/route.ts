import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { writeAuditLog } from "@/lib/auth/audit";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { ensureTenantStoreCode } from "@/lib/tenant/store-code";

const BUILTIN_PREMIUM_3D = [
  {
    title: "Zapatos Deportivos Street Pro 3D",
    description:
      "Modelo 3D escaneado fotorrealista con suela labrada y rotación 360°.",
    modelUrl: "preset:sneaker",
    previewImageUrl: "/models/previews/sneaker.jpg",
    defaultPrice: "85.00",
    isBuiltIn: true,
  },
  {
    title: "Torta Drip Ganache Mocha & Fresas 3D",
    description:
      "Torta de chocolate con ganache brillante, 10 rosetones y fresas frescas en 3D.",
    modelUrl: "preset:cake",
    previewImageUrl: "/models/previews/cake.jpg",
    defaultPrice: "42.00",
    isBuiltIn: true,
  },
  {
    title: "Teléfono Celular Titanium Pro 5G 3D",
    description:
      "Smartphone chasis titanio con pantalla OLED, triple cámara y puerto USB-C.",
    modelUrl: "preset:phone",
    previewImageUrl: "/models/previews/phone.jpg",
    defaultPrice: "899.00",
    isBuiltIn: true,
  },
  {
    title: "Audífonos Studio Wireless ANC 3D",
    description:
      "Audífonos inalámbricos en aluminio anodizado teal con anillos dorados.",
    modelUrl: "preset:headphones",
    previewImageUrl: "/models/previews/headphones.jpg",
    defaultPrice: "165.00",
    isBuiltIn: true,
  },
];

async function ensureBuiltinCatalogSeeded() {
  const count = await prisma.premium3dCatalogItem.count();
  if (count === 0) {
    await prisma.premium3dCatalogItem.createMany({
      data: BUILTIN_PREMIUM_3D.map((item) => ({
        title: item.title,
        description: item.description,
        modelUrl: item.modelUrl,
        previewImageUrl: item.previewImageUrl,
        defaultPrice: new Prisma.Decimal(item.defaultPrice),
        isBuiltIn: item.isBuiltIn,
      })),
    });
  }
}

function slugifyProduct(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

const createCatalogItemSchema = z.object({
  action: z.literal("create_item"),
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(500).optional(),
  modelUrl: z.string().trim().min(2).max(500),
  previewImageUrl: z.string().trim().max(500).optional(),
  defaultPrice: z.coerce.number().positive().max(999999),
});

const assignToStoreSchema = z.object({
  action: z.literal("assign_to_store"),
  storeIdentifier: z.string().trim().min(2).max(64),
  catalogItemId: z.string().uuid(),
  productName: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(1000).optional(),
  price: z.coerce.number().positive().max(999999),
  stock: z.coerce.number().int().min(0).max(999999).default(10),
  categoryId: z.string().uuid().optional().nullable(),
  newCategoryName: z.string().trim().min(2).max(80).optional().nullable(),
});

const postSchema = z.discriminatedUnion("action", [
  createCatalogItemSchema,
  assignToStoreSchema,
]);

export async function GET() {
  try {
    await requireSuperAdmin({ allowWhileImpersonating: false });
    await ensureBuiltinCatalogSeeded();

    const [catalogItems, rawTenants, assignedProducts] = await Promise.all([
      prisma.premium3dCatalogItem.findMany({
        orderBy: [{ isBuiltIn: "desc" }, { createdAt: "desc" }],
      }),
      prisma.tenant.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          slug: true,
          storeCode: true,
          name: true,
          country: true,
          currency: true,
          status: true,
          categories: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            select: { id: true, name: true },
          },
        },
      }),
      prisma.product.findMany({
        where: { isPremium3d: true },
        orderBy: { createdAt: "desc" },
        take: 40,
        select: {
          id: true,
          name: true,
          model3dUrl: true,
          createdAt: true,
          tenant: { select: { id: true, name: true, slug: true, storeCode: true } },
          category: { select: { id: true, name: true } },
        },
      }),
    ]);

    const tenants = await Promise.all(
      rawTenants.map(async (t) => ({
        ...t,
        storeCode: await ensureTenantStoreCode(t.id, t.storeCode),
      }))
    );

    return NextResponse.json({
      catalogItems: catalogItems.map((c) => ({
        ...c,
        defaultPrice: c.defaultPrice.toFixed(2),
      })),
      tenants,
      assignedProducts,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireSuperAdmin({ allowWhileImpersonating: false });
    const body = postSchema.parse(await request.json());

    if (body.action === "create_item") {
      const created = await prisma.premium3dCatalogItem.create({
        data: {
          title: body.title,
          description: body.description || null,
          modelUrl: body.modelUrl,
          previewImageUrl: body.previewImageUrl || null,
          defaultPrice: new Prisma.Decimal(body.defaultPrice.toFixed(2)),
          isBuiltIn: false,
        },
      });
      return NextResponse.json(
        {
          item: {
            ...created,
            defaultPrice: created.defaultPrice.toFixed(2),
          },
        },
        { status: 201 }
      );
    }

    // action === "assign_to_store"
    const normalizedIdentifier = body.storeIdentifier.trim();
    const tenant = await prisma.tenant.findFirst({
      where: {
        OR: [
          { id: /^[0-9a-f-]{36}$/i.test(normalizedIdentifier) ? normalizedIdentifier : undefined },
          { storeCode: normalizedIdentifier.toUpperCase() },
          { slug: normalizedIdentifier.toLowerCase() },
        ],
      },
    });
    if (!tenant) {
      throw new AppError(
        404,
        "NOT_FOUND",
        `No se encontró ninguna tienda con ID o slug "${normalizedIdentifier}".`
      );
    }

    const catalogItem = await prisma.premium3dCatalogItem.findUnique({
      where: { id: body.catalogItemId },
    });
    if (!catalogItem) {
      throw new AppError(404, "NOT_FOUND", "Modelo 3D no encontrado en el Almacén Premium.");
    }

    const finalTitle = (body.productName || catalogItem.title).slice(0, 140);
    const finalDesc =
      body.description ??
      catalogItem.description ??
      "Producto interactivo en 3D 360° gestionado por TUNA.";

    const createdProduct = await prisma.$transaction(async (tx) => {
      let resolvedCategoryId: string | null = body.categoryId || null;

      if (!resolvedCategoryId && body.newCategoryName) {
        const catSlug = `${slugifyProduct(body.newCategoryName) || "premium-3d"}-${Date.now()
          .toString(36)
          .slice(-4)}`;
        const newCat = await tx.category.create({
          data: {
            tenantId: tenant.id,
            name: body.newCategoryName,
            slug: catSlug,
            isActive: true,
          },
        });
        resolvedCategoryId = newCat.id;
      }

      let primaryMediaAssetId: string | null = null;
      if (catalogItem.previewImageUrl) {
        const uniqueKey = `premium3d/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const asset = await tx.mediaAsset.create({
          data: {
            tenantId: tenant.id,
            originalFilename: `${slugifyProduct(finalTitle)}.jpg`,
            fullKey: `${uniqueKey}-full.jpg`,
            thumbKey: `${uniqueKey}-thumb.jpg`,
            fullUrl: catalogItem.previewImageUrl,
            thumbUrl: catalogItem.previewImageUrl,
            mimeType: "image/jpeg",
            width: 1024,
            height: 1024,
            fullBytes: 0,
            thumbBytes: 0,
            totalBytes: 0,
          },
        });
        primaryMediaAssetId = asset.id;
      }

      const uniqueSuffix = Date.now().toString(36).slice(-5);
      const productSlug = `${slugifyProduct(finalTitle) || "producto-3d"}-${uniqueSuffix}`;
      const sku = `3D-${uniqueSuffix.toUpperCase()}`;

      const product = await tx.product.create({
        data: {
          tenantId: tenant.id,
          categoryId: resolvedCategoryId,
          name: finalTitle,
          slug: productSlug,
          description: finalDesc,
          isActive: true,
          isFeatured: true,
          primaryMediaAssetId,
          model3dUrl: catalogItem.modelUrl,
          isPremium3d: true,
        },
      });

      await tx.productVariant.create({
        data: {
          tenantId: tenant.id,
          productId: product.id,
          sku,
          name: "Estándar 3D",
          price: new Prisma.Decimal(body.price.toFixed(2)),
          stock: body.stock,
          trackStock: true,
          isActive: true,
        },
      });

      return product;
    });

    await writeAuditLog(prisma, {
      actorUserId: actor.user.id,
      tenantId: tenant.id,
      action: "PREMIUM_3D_ASSIGNED",
      entityType: "Product",
      entityId: createdProduct.id,
      metadata: {
        storeCode: tenant.storeCode,
        catalogItemId: catalogItem.id,
        modelUrl: catalogItem.modelUrl,
      },
    });

    return NextResponse.json({ product: createdProduct, tenantSlug: tenant.slug }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
