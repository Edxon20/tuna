import { InventoryReason, Prisma } from "@prisma/client";
import Papa from "papaparse";
import readXlsxFile from "read-excel-file/node";
import writeXlsxFile from "write-excel-file/node";
import { z } from "zod";
import { writeAuditLog } from "@/lib/auth/audit";
import { TenantAccessContext } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/http/errors";
import { buildCsvWithBom } from "@/lib/reports/service";
import { slugify } from "@/lib/validation/slug";

export const MAX_BULK_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_BULK_IMPORT_ROWS = 1000;

export const BULK_CSV_HEADERS = [
  "sku",
  "product_slug",
  "product_name",
  "category_slug",
  "category_name",
  "description",
  "is_active",
  "is_featured",
  "variant_name",
  "price",
  "compare_at_price",
  "stock",
  "track_stock",
  "attributes_json",
];

function parseBooleanFlexible(val: unknown, fallback = true): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const clean = val.trim().toLowerCase();
    if (["true", "1", "si", "sí", "yes"].includes(clean)) return true;
    if (["false", "0", "no"].includes(clean)) return false;
  }
  return fallback;
}

function parseAttributesJson(val: unknown): Record<string, unknown> {
  if (!val) return {};
  if (typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return {};
    const parsed = JSON.parse(trimmed);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("attributes_json debe ser un objeto JSON válido.");
    }
    return parsed as Record<string, unknown>;
  }
  throw new Error("attributes_json inválido.");
}

export const bulkProductRowSchema = z.object({
  sku: z.string().trim().min(1, "SKU obligatorio.").max(64),
  product_slug: z.string().trim().max(160).optional().default(""),
  product_name: z.string().trim().min(1, "Nombre de producto obligatorio.").max(140),
  category_slug: z.string().trim().max(96).optional().default(""),
  category_name: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  is_active: z.preprocess((v) => parseBooleanFlexible(v, true), z.boolean()),
  is_featured: z.preprocess((v) => parseBooleanFlexible(v, false), z.boolean()),
  variant_name: z.string().trim().min(1, "Nombre de variante obligatorio.").max(120),
  price: z.coerce.number().finite().min(0, "El precio no puede ser negativo.").max(99999999),
  compare_at_price: z.preprocess(
    (v) => (v === "" || v == null ? null : v),
    z.coerce.number().finite().min(0).max(99999999).nullable()
  ),
  stock: z.coerce.number().int("Stock debe ser entero.").min(0).max(999999),
  track_stock: z.preprocess((v) => parseBooleanFlexible(v, true), z.boolean()),
  attributes_json: z.preprocess(
    (v) => parseAttributesJson(v),
    z.record(z.string(), z.unknown())
  ),
});

export type BulkProductRow = z.infer<typeof bulkProductRowSchema>;

export async function exportTenantProducts(tenantId: string, format: "csv" | "json" | "xlsx") {
  const variants = await prisma.productVariant.findMany({
    where: { tenantId },
    include: {
      product: {
        include: {
          category: { select: { slug: true, name: true } },
        },
      },
    },
    orderBy: [{ product: { name: "asc" } }, { createdAt: "asc" }],
  });

  const normalizedRows = variants.map((v) => ({
    sku: v.sku,
    product_slug: v.product.slug,
    product_name: v.product.name,
    category_slug: v.product.category?.slug ?? "",
    category_name: v.product.category?.name ?? "",
    description: v.product.description ?? "",
    is_active: v.product.isActive,
    is_featured: v.product.isFeatured,
    variant_name: v.name,
    price: v.price.toString(),
    compare_at_price: v.compareAtPrice ? v.compareAtPrice.toString() : "",
    stock: v.stock,
    track_stock: v.trackStock,
    attributes_json: JSON.stringify(v.attributes ?? {}),
  }));

  if (format === "json") {
    return { format: "json" as const, rows: normalizedRows };
  }

  if (format === "xlsx") {
    const sheetRows = [
      BULK_CSV_HEADERS.map((h) => ({ value: h, fontWeight: "bold" as const })),
      ...normalizedRows.map((r) => [
        { value: r.sku },
        { value: r.product_slug },
        { value: r.product_name },
        { value: r.category_slug },
        { value: r.category_name },
        { value: r.description },
        { value: String(r.is_active) },
        { value: String(r.is_featured) },
        { value: r.variant_name },
        { value: Number(r.price), type: Number },
        { value: r.compare_at_price ? Number(r.compare_at_price) : "", type: r.compare_at_price ? Number : String },
        { value: r.stock, type: Number },
        { value: String(r.track_stock) },
        { value: r.attributes_json },
      ]),
    ];
    const buffer = await writeXlsxFile(sheetRows as never).toBuffer();
    return { format: "xlsx" as const, xlsx: buffer };
  }

  const csv = buildCsvWithBom(
    BULK_CSV_HEADERS,
    normalizedRows.map((r) => [
      r.sku,
      r.product_slug,
      r.product_name,
      r.category_slug,
      r.category_name,
      r.description,
      String(r.is_active),
      String(r.is_featured),
      r.variant_name,
      r.price,
      r.compare_at_price,
      r.stock,
      String(r.track_stock),
      r.attributes_json,
    ])
  );

  return { format: "csv" as const, csv };
}

export function parseCsvToRawRows(csvText: string): Array<Record<string, unknown>> {
  const cleanText = csvText.replace(/^\uFEFF/, "");
  const parsed = Papa.parse<Record<string, unknown>>(cleanText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new AppError(422, "VALIDATION_ERROR", "No se pudo leer el archivo CSV.");
  }

  return parsed.data;
}

export async function parseXlsxToRawRows(buffer: Buffer): Promise<Array<Record<string, unknown>>> {
  const rows = (await readXlsxFile(buffer)) as unknown as unknown[][];
  if (!Array.isArray(rows) || rows.length < 2 || !Array.isArray(rows[0])) {
    throw new AppError(422, "VALIDATION_ERROR", "El archivo Excel no contiene filas de productos.");
  }

  const headers = rows[0].map((cell) => String(cell ?? "").trim().toLowerCase());
  const result: Array<Record<string, unknown>> = [];

  for (let i = 1; i < rows.length; i++) {
    const rowValues = rows[i];
    if (!Array.isArray(rowValues) || rowValues.every((v) => v === null || v === "")) continue;
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      obj[key] = rowValues[c] ?? "";
    }
    result.push(obj);
  }

  return result;
}

export async function previewBulkImport(
  tenantId: string,
  rawRows: Array<Record<string, unknown>>
) {
  if (rawRows.length === 0) {
    throw new AppError(422, "VALIDATION_ERROR", "El archivo no contiene filas de productos.");
  }
  if (rawRows.length > MAX_BULK_IMPORT_ROWS) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      `El lote excede el máximo de ${MAX_BULK_IMPORT_ROWS} filas.`
    );
  }

  const existingVariants = await prisma.productVariant.findMany({
    where: { tenantId },
    select: { sku: true },
  });
  const existingSkus = new Set(existingVariants.map((v) => v.sku.toLowerCase()));
  const seenSkus = new Set<string>();

  const previewRows: Array<{
    rowNumber: number;
    sku: string;
    productName: string;
    variantName: string;
    price: string;
    stock: number;
    action: "CREATE" | "UPDATE" | "ERROR";
    errorMessage?: string;
  }> = [];

  const errors: Array<{ rowNumber: number; sku: string; message: string }> = [];
  const validPayload: BulkProductRow[] = [];

  let toCreate = 0;
  let toUpdate = 0;

  for (let idx = 0; idx < rawRows.length; idx++) {
    const rowNumber = idx + 1;
    const raw = rawRows[idx];

    try {
      const parsed = bulkProductRowSchema.parse(raw);
      const skuLower = parsed.sku.toLowerCase();

      if (seenSkus.has(skuLower)) {
        throw new Error(`SKU duplicado dentro del mismo archivo: ${parsed.sku}`);
      }
      seenSkus.add(skuLower);

      const resolvedSlug = parsed.product_slug
        ? slugify(parsed.product_slug)
        : slugify(parsed.product_name);
      if (!resolvedSlug) {
        throw new Error("No se pudo derivar un product_slug válido.");
      }
      parsed.product_slug = resolvedSlug;

      const isUpdate = existingSkus.has(skuLower);
      if (isUpdate) toUpdate += 1;
      else toCreate += 1;

      validPayload.push(parsed);
      previewRows.push({
        rowNumber,
        sku: parsed.sku,
        productName: parsed.product_name,
        variantName: parsed.variant_name,
        price: parsed.price.toFixed(2),
        stock: parsed.stock,
        action: isUpdate ? "UPDATE" : "CREATE",
      });
    } catch (err) {
      const message =
        err instanceof z.ZodError
          ? err.issues.map((i) => i.message).join(" ")
          : err instanceof Error
            ? err.message
            : "Fila inválida.";
      const skuFallback = String(raw?.sku ?? "");
      errors.push({ rowNumber, sku: skuFallback, message });
      previewRows.push({
        rowNumber,
        sku: skuFallback,
        productName: String(raw?.product_name ?? ""),
        variantName: String(raw?.variant_name ?? ""),
        price: String(raw?.price ?? ""),
        stock: Number(raw?.stock ?? 0) || 0,
        action: "ERROR",
        errorMessage: message,
      });
    }
  }

  return {
    summary: {
      totalRows: rawRows.length,
      validRows: validPayload.length,
      toCreate,
      toUpdate,
      errorRows: errors.length,
    },
    canCommit: errors.length === 0 && validPayload.length > 0,
    previewRows,
    errors,
    validPayload,
  };
}

export async function commitBulkImport(
  ctx: TenantAccessContext,
  rows: BulkProductRow[]
) {
  if (rows.length === 0 || rows.length > MAX_BULK_IMPORT_ROWS) {
    throw new AppError(422, "VALIDATION_ERROR", "Cantidad de filas inválida para importar.");
  }

  const seenSkus = new Set<string>();
  for (const r of rows) {
    const key = r.sku.toLowerCase();
    if (seenSkus.has(key)) {
      throw new AppError(422, "VALIDATION_ERROR", `SKU duplicado en el lote: ${r.sku}`);
    }
    seenSkus.add(key);
  }

  const result = await prisma.$transaction(async (tx) => {
    let createdCount = 0;
    let updatedCount = 0;
    let movementsCreated = 0;

    for (const row of rows) {
      const productSlug = slugify(row.product_slug || row.product_name);
      if (!productSlug) {
        throw new AppError(422, "VALIDATION_ERROR", `Slug inválido para ${row.product_name}`);
      }

      let categoryId: string | null = null;
      const catSlug = slugify(row.category_slug || row.category_name);
      if (catSlug) {
        const category = await tx.category.upsert({
          where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: catSlug } },
          update: {
            ...(row.category_name ? { name: row.category_name } : {}),
          },
          create: {
            tenantId: ctx.tenant.id,
            slug: catSlug,
            name: row.category_name || catSlug,
            sortOrder: 0,
            isActive: true,
          },
        });
        categoryId = category.id;
      }

      const product = await tx.product.upsert({
        where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: productSlug } },
        update: {
          name: row.product_name,
          categoryId,
          description: row.description || null,
          isActive: row.is_active,
          isFeatured: row.is_featured,
        },
        create: {
          tenantId: ctx.tenant.id,
          slug: productSlug,
          name: row.product_name,
          categoryId,
          description: row.description || null,
          isActive: row.is_active,
          isFeatured: row.is_featured,
        },
      });

      const existingVariant = await tx.productVariant.findUnique({
        where: { tenantId_sku: { tenantId: ctx.tenant.id, sku: row.sku } },
      });

      if (existingVariant) {
        await tx.productVariant.update({
          where: { id: existingVariant.id },
          data: {
            productId: product.id,
            name: row.variant_name,
            price: new Prisma.Decimal(row.price).toDecimalPlaces(2),
            compareAtPrice:
              row.compare_at_price != null
                ? new Prisma.Decimal(row.compare_at_price).toDecimalPlaces(2)
                : null,
            stock: row.stock,
            trackStock: row.track_stock,
            attributes: row.attributes_json as Prisma.InputJsonValue,
            isActive: row.is_active,
          },
        });
        updatedCount += 1;

        if (existingVariant.stock !== row.stock) {
          await tx.inventoryMovement.create({
            data: {
              tenantId: ctx.tenant.id,
              variantId: existingVariant.id,
              delta: row.stock - existingVariant.stock,
              previousStock: existingVariant.stock,
              newStock: row.stock,
              reason: InventoryReason.BULK_IMPORT,
              actorUserId: ctx.user.id,
            },
          });
          movementsCreated += 1;
        }
      } else {
        const createdVariant = await tx.productVariant.create({
          data: {
            tenantId: ctx.tenant.id,
            productId: product.id,
            sku: row.sku,
            name: row.variant_name,
            price: new Prisma.Decimal(row.price).toDecimalPlaces(2),
            compareAtPrice:
              row.compare_at_price != null
                ? new Prisma.Decimal(row.compare_at_price).toDecimalPlaces(2)
                : null,
            stock: row.stock,
            trackStock: row.track_stock,
            attributes: row.attributes_json as Prisma.InputJsonValue,
            isActive: row.is_active,
          },
        });
        createdCount += 1;

        if (row.stock > 0) {
          await tx.inventoryMovement.create({
            data: {
              tenantId: ctx.tenant.id,
              variantId: createdVariant.id,
              delta: row.stock,
              previousStock: 0,
              newStock: row.stock,
              reason: InventoryReason.BULK_IMPORT,
              actorUserId: ctx.user.id,
            },
          });
          movementsCreated += 1;
        }
      }
    }

    return { createdCount, updatedCount, movementsCreated };
  });

  await writeAuditLog(prisma, {
    tenantId: ctx.tenant.id,
    actorUserId: ctx.user.id,
    impersonatedByUserId: ctx.impersonatedBy,
    action: "BULK_IMPORT_COMMIT",
    entityType: "ProductVariant",
    metadata: result,
  });

  return result;
}
