import { ModuleKey, TenantStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { writeAuditLog } from "@/lib/auth/audit";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const patchTenantSchema = z.object({
  status: z.enum(["TRIAL", "ACTIVE", "SUSPENDED"]).optional(),
  trialEndsAt: z.string().datetime().nullable().optional(),
  storageQuotaBytes: z.coerce.number().int().min(1048576).optional(),
  customDesignEnabled: z.boolean().optional(),
  customDesignId: z.string().trim().max(64).nullable().optional(),
  customDesignConfig: z
    .object({
      designName: z.string().trim().max(80).optional(),
      badgeText: z.string().trim().max(60).optional(),
      bannerMessage: z.string().trim().max(180).optional(),
      heroTitle: z.string().trim().max(140).optional(),
      heroSubtitle: z.string().trim().max(500).optional(),
      primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      customCss: z.string().max(4000).optional(),
    })
    .nullable()
    .optional(),
  featureFlags: z
    .array(
      z.object({
        moduleKey: z.enum([
          "REPORTS",
          "BULK_IMPORT",
          "MEDIA_LIBRARY",
          "CUSTOM_THEME",
          "CUSTOMERS_CRM",
          "MANUAL_EXCHANGE_RATE",
        ]),
        enabled: z.boolean(),
      })
    )
    .optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ tenantId: string }> }
) {
  try {
    await requireSuperAdmin();
    const { tenantId } = await context.params;

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        featureFlags: { orderBy: { moduleKey: "asc" } },
      },
    });

    if (!tenant) {
      throw new AppError(404, "TENANT_NOT_FOUND", "Tienda no encontrada.");
    }

    return NextResponse.json(
      {
        tenant: {
          ...tenant,
          storageQuotaBytes: Number(tenant.storageQuotaBytes),
          storageUsedBytes: Number(tenant.storageUsedBytes),
          manualExchangeRate: tenant.manualExchangeRate?.toString() ?? null,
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
  context: { params: Promise<{ tenantId: string }> }
) {
  try {
    const ctx = await requireSuperAdmin();
    const { tenantId } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchTenantSchema.parse(rawBody);
    const existing = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!existing) {
      throw new AppError(404, "TENANT_NOT_FOUND", "Tienda no encontrada.");
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.featureFlags) {
        for (const f of parsed.featureFlags) {
          await tx.storeFeatureFlag.upsert({
            where: {
              tenantId_moduleKey: {
                tenantId: existing.id,
                moduleKey: f.moduleKey as ModuleKey,
              },
            },
            update: { enabled: f.enabled },
            create: {
              tenantId: existing.id,
              moduleKey: f.moduleKey as ModuleKey,
              enabled: f.enabled,
            },
          });
        }
      }

      if (
        parsed.customDesignEnabled !== undefined ||
        parsed.customDesignId !== undefined ||
        parsed.customDesignConfig !== undefined
      ) {
        await tx.storeTheme.upsert({
          where: { tenantId: existing.id },
          update: {
            ...(parsed.customDesignEnabled !== undefined
              ? { customDesignEnabled: parsed.customDesignEnabled }
              : {}),
            ...(parsed.customDesignId !== undefined
              ? { customDesignId: parsed.customDesignId }
              : {}),
            ...(parsed.customDesignConfig !== undefined
              ? {
                  customDesignConfig:
                    parsed.customDesignConfig === null
                      ? undefined
                      : parsed.customDesignConfig,
                }
              : {}),
          },
          create: {
            tenantId: existing.id,
            customDesignEnabled: parsed.customDesignEnabled ?? false,
            customDesignId: parsed.customDesignId ?? null,
            ...(parsed.customDesignConfig ? { customDesignConfig: parsed.customDesignConfig } : {}),
          },
        });

        if (parsed.customDesignEnabled && parsed.customDesignConfig) {
          await tx.storeMessage.create({
            data: {
              tenantId: existing.id,
              senderName: "Super Admin · TUNA",
              senderContact: "Plantilla a la Medida",
              message: `¡Tu plantilla a la medida "${
                parsed.customDesignConfig.designName || parsed.customDesignId || "Exclusiva"
              }" ya fue asignada! Ve a Apariencia y presiona el botón dorado "Aplicar cambio" para activarla en tu tienda.`,
            },
          });
        }
      }

      return tx.tenant.update({
        where: { id: existing.id },
        data: {
          ...(parsed.status !== undefined ? { status: parsed.status as TenantStatus } : {}),
          ...(parsed.trialEndsAt !== undefined
            ? { trialEndsAt: parsed.trialEndsAt ? new Date(parsed.trialEndsAt) : null }
            : {}),
          ...(parsed.storageQuotaBytes !== undefined
            ? { storageQuotaBytes: BigInt(parsed.storageQuotaBytes) }
            : {}),
        },
        include: { featureFlags: { orderBy: { moduleKey: "asc" } } },
      });
    });

    await writeAuditLog(prisma, {
      tenantId: updated.id,
      actorUserId: ctx.user.id,
      action: "TENANT_SUPER_ADMIN_UPDATED",
      entityType: "Tenant",
      entityId: updated.id,
      metadata: parsed,
    });

    return NextResponse.json(
      {
        tenant: {
          ...updated,
          storageQuotaBytes: Number(updated.storageQuotaBytes),
          storageUsedBytes: Number(updated.storageUsedBytes),
          manualExchangeRate: updated.manualExchangeRate?.toString() ?? null,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
