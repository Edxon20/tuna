import crypto from "node:crypto";
import sharp, { type Metadata } from "sharp";
import { TenantAccessContext } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/http/errors";
import { buildMediaKeys, getStorageAdapter } from "@/lib/storage";

export const MAX_MEDIA_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_INPUT_FORMATS = new Set(["jpeg", "jpg", "png", "webp", "avif", "gif"]);

export interface ProcessedWebpImage {
  fullBuffer: Buffer;
  thumbBuffer: Buffer;
  width: number;
  height: number;
  fullBytes: number;
  thumbBytes: number;
  totalBytes: number;
}

export async function processImageToWebp(inputBuffer: Buffer): Promise<ProcessedWebpImage> {
  if (inputBuffer.byteLength === 0) {
    throw new AppError(422, "VALIDATION_ERROR", "El archivo de imagen está vacío.");
  }
  if (inputBuffer.byteLength > MAX_MEDIA_UPLOAD_BYTES) {
    throw new AppError(
      413,
      "PAYLOAD_TOO_LARGE",
      "La imagen supera el límite máximo permitido de 10 MB."
    );
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(inputBuffer, { failOn: "error" }).metadata();
  } catch {
    throw new AppError(422, "VALIDATION_ERROR", "El archivo no es una imagen válida.");
  }

  if (!metadata.format || !ALLOWED_INPUT_FORMATS.has(metadata.format.toLowerCase())) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      "Formato de imagen no soportado. Usa JPG, PNG, WebP o AVIF."
    );
  }

  const fullResult = await sharp(inputBuffer)
    .rotate() // auto-orient and strip EXIF
    .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const thumbResult = await sharp(inputBuffer)
    .rotate()
    .resize({ width: 400, height: 400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer({ resolveWithObject: true });

  const fullBytes = fullResult.data.byteLength;
  const thumbBytes = thumbResult.data.byteLength;

  return {
    fullBuffer: fullResult.data,
    thumbBuffer: thumbResult.data,
    width: fullResult.info.width,
    height: fullResult.info.height,
    fullBytes,
    thumbBytes,
    totalBytes: fullBytes + thumbBytes,
  };
}

export async function uploadTenantMediaAsset(
  ctx: TenantAccessContext,
  params: { originalFilename: string; buffer: Buffer }
) {
  const processed = await processImageToWebp(params.buffer);
  const assetId = crypto.randomUUID();
  const { fullKey, thumbKey } = buildMediaKeys(ctx.tenant.id, assetId);
  const storage = getStorageAdapter();

  // Atomic quota reservation
  const reserved = await prisma.$executeRaw`
    UPDATE tenants
    SET storage_used_bytes = storage_used_bytes + ${BigInt(processed.totalBytes)}
    WHERE id = ${ctx.tenant.id}::uuid
      AND (storage_used_bytes + ${BigInt(processed.totalBytes)}) <= storage_quota_bytes
  `;

  if (Number(reserved) === 0) {
    throw new AppError(
      413,
      "QUOTA_EXCEEDED",
      "Has alcanzado el límite de almacenamiento de tu tienda."
    );
  }

  try {
    const [fullPut, thumbPut] = await Promise.all([
      storage.putObject({
        key: fullKey,
        body: processed.fullBuffer,
        contentType: "image/webp",
      }),
      storage.putObject({
        key: thumbKey,
        body: processed.thumbBuffer,
        contentType: "image/webp",
      }),
    ]);

    const asset = await prisma.mediaAsset.create({
      data: {
        id: assetId,
        tenantId: ctx.tenant.id,
        originalFilename: params.originalFilename.slice(0, 255),
        fullKey,
        thumbKey,
        fullUrl: fullPut.url,
        thumbUrl: thumbPut.url,
        mimeType: "image/webp",
        width: processed.width,
        height: processed.height,
        fullBytes: processed.fullBytes,
        thumbBytes: processed.thumbBytes,
        totalBytes: processed.totalBytes,
      },
    });

    const updatedTenant = await prisma.tenant.findUniqueOrThrow({
      where: { id: ctx.tenant.id },
      select: { storageUsedBytes: true, storageQuotaBytes: true },
    });

    return {
      asset,
      quota: {
        usedBytes: Number(updatedTenant.storageUsedBytes),
        quotaBytes: Number(updatedTenant.storageQuotaBytes),
        remainingBytes: Math.max(
          0,
          Number(updatedTenant.storageQuotaBytes) - Number(updatedTenant.storageUsedBytes)
        ),
      },
    };
  } catch (err) {
    // Rollback reserved quota and any uploaded objects on failure
    await prisma.$executeRaw`
      UPDATE tenants
      SET storage_used_bytes = GREATEST(0, storage_used_bytes - ${BigInt(processed.totalBytes)})
      WHERE id = ${ctx.tenant.id}::uuid
    `.catch(() => {});
    await Promise.allSettled([
      storage.deleteObject(fullKey),
      storage.deleteObject(thumbKey),
    ]);

    if (err instanceof AppError) throw err;
    throw new AppError(500, "STORAGE_ERROR", "No se pudo almacenar la imagen.");
  }
}

export async function deleteTenantMediaAsset(ctx: TenantAccessContext, assetId: string) {
  const asset = await prisma.mediaAsset.findFirst({
    where: { id: assetId, tenantId: ctx.tenant.id },
  });

  if (!asset) {
    throw new AppError(404, "NOT_FOUND", "Imagen no encontrada en esta tienda.");
  }

  const storage = getStorageAdapter();

  await prisma.$transaction(async (tx) => {
    await tx.product.updateMany({
      where: { tenantId: ctx.tenant.id, primaryMediaAssetId: asset.id },
      data: { primaryMediaAssetId: null },
    });
    await tx.category.updateMany({
      where: { tenantId: ctx.tenant.id, mediaAssetId: asset.id },
      data: { mediaAssetId: null, imageUrl: null },
    });
    await tx.storeTheme.updateMany({
      where: { tenantId: ctx.tenant.id, logoAssetId: asset.id },
      data: { logoAssetId: null, logoUrl: null },
    });
    await tx.storeTheme.updateMany({
      where: { tenantId: ctx.tenant.id, heroBannerAssetId: asset.id },
      data: { heroBannerAssetId: null, heroBannerUrl: null },
    });
    await tx.mediaAsset.delete({ where: { id: asset.id } });
    await tx.$executeRaw`
      UPDATE tenants
      SET storage_used_bytes = GREATEST(0, storage_used_bytes - ${BigInt(asset.totalBytes)})
      WHERE id = ${ctx.tenant.id}::uuid
    `;
  });

  await Promise.allSettled([
    storage.deleteObject(asset.fullKey),
    storage.deleteObject(asset.thumbKey),
  ]);

  const updatedTenant = await prisma.tenant.findUniqueOrThrow({
    where: { id: ctx.tenant.id },
    select: { storageUsedBytes: true, storageQuotaBytes: true },
  });

  return {
    ok: true,
    quota: {
      usedBytes: Number(updatedTenant.storageUsedBytes),
      quotaBytes: Number(updatedTenant.storageQuotaBytes),
      remainingBytes: Math.max(
        0,
        Number(updatedTenant.storageQuotaBytes) - Number(updatedTenant.storageUsedBytes)
      ),
    },
  };
}
