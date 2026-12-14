import { Country, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { resolveEffectiveRateForTenant } from "@/lib/currency/bcv";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { normalizeWhatsappDigits } from "@/lib/validation/slug";

const patchSettingsSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  whatsappPhone: z.string().trim().min(8).max(24).optional(),
  whatsappMessageMode: z.enum(["FULL_SUMMARY", "CODE_ONLY"]).optional(),
  currency: z.enum(["USD", "EUR"]).optional(),
  useManualExchangeRate: z.boolean().optional(),
  manualExchangeRate: z.coerce.number().positive().max(9999999).nullable().optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      allowSuspendedRead: true,
    });

    const [featureFlags, effectiveExchangeRate] = await Promise.all([
      prisma.storeFeatureFlag.findMany({
        where: { tenantId: ctx.tenant.id },
        orderBy: { moduleKey: "asc" },
      }),
      resolveEffectiveRateForTenant(ctx.tenant),
    ]);

    return NextResponse.json(
      {
        settings: {
          id: ctx.tenant.id,
          slug: ctx.tenant.slug,
          name: ctx.tenant.name,
          country: ctx.tenant.country,
          currency: ctx.tenant.currency,
          secondaryCurrency: ctx.tenant.secondaryCurrency,
          status: ctx.tenant.status,
          whatsappPhone: ctx.tenant.whatsappPhone,
          whatsappMessageMode: ctx.tenant.whatsappMessageMode,
          useManualExchangeRate: ctx.tenant.useManualExchangeRate,
          manualExchangeRate: ctx.tenant.manualExchangeRate?.toString() ?? null,
        },
        featureFlags,
        effectiveExchangeRate,
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchSettingsSchema.parse(rawBody);

    if (
      parsed.useManualExchangeRate !== undefined ||
      parsed.manualExchangeRate !== undefined
    ) {
      if (ctx.tenant.country !== "VE") {
        throw new AppError(
          422,
          "VALIDATION_ERROR",
          "La tasa manual solo está disponible para tiendas en Venezuela."
        );
      }

      const flag = await prisma.storeFeatureFlag.findUnique({
        where: {
          tenantId_moduleKey: {
            tenantId: ctx.tenant.id,
            moduleKey: "MANUAL_EXCHANGE_RATE",
          },
        },
      });
      if (flag && !flag.enabled) {
        throw new AppError(
          403,
          "FEATURE_DISABLED",
          "El módulo de tasa manual está deshabilitado para esta tienda."
        );
      }
    }

    const nextUseManual =
      parsed.useManualExchangeRate ?? ctx.tenant.useManualExchangeRate;
    const nextManualRate =
      parsed.manualExchangeRate !== undefined
        ? parsed.manualExchangeRate
        : ctx.tenant.manualExchangeRate?.toNumber() ?? null;

    if (nextUseManual && (!nextManualRate || nextManualRate <= 0)) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        "Debes indicar una tasa manual positiva para activarla."
      );
    }

    const normalizedPhone = parsed.whatsappPhone
      ? normalizeWhatsappDigits(parsed.whatsappPhone, ctx.tenant.country as Country)
      : undefined;

    const updated = await prisma.tenant.update({
      where: { id: ctx.tenant.id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(normalizedPhone !== undefined ? { whatsappPhone: normalizedPhone } : {}),
        ...(parsed.whatsappMessageMode !== undefined
          ? { whatsappMessageMode: parsed.whatsappMessageMode }
          : {}),
        ...(parsed.currency !== undefined && ctx.tenant.country === "VE"
          ? { currency: parsed.currency }
          : {}),
        ...(parsed.useManualExchangeRate !== undefined
          ? { useManualExchangeRate: parsed.useManualExchangeRate }
          : {}),
        ...(parsed.manualExchangeRate !== undefined
          ? {
              manualExchangeRate:
                parsed.manualExchangeRate != null
                  ? new Prisma.Decimal(parsed.manualExchangeRate).toDecimalPlaces(6)
                  : null,
            }
          : {}),
      },
    });

    return NextResponse.json(
      {
        settings: {
          id: updated.id,
          slug: updated.slug,
          name: updated.name,
          country: updated.country,
          currency: updated.currency,
          secondaryCurrency: updated.secondaryCurrency,
          status: updated.status,
          whatsappPhone: updated.whatsappPhone,
          whatsappMessageMode: updated.whatsappMessageMode,
          useManualExchangeRate: updated.useManualExchangeRate,
          manualExchangeRate: updated.manualExchangeRate?.toString() ?? null,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
