import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const hexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color hexadecimal inválido.");

const patchThemeSchema = z.object({
  logoAssetId: z.string().uuid().nullable().optional(),
  heroBannerAssetId: z.string().uuid().nullable().optional(),
  palettePreset: z
    .enum(["TUNA_FRESH", "WARM_BAKERY", "MINIMAL_NOIR", "OCEAN_MARKET", "CUSTOM"])
    .optional(),
  primaryColor: hexColorSchema.optional(),
  secondaryColor: hexColorSchema.optional(),
  accentColor: hexColorSchema.optional(),
  backgroundColor: hexColorSchema.optional(),
  textColor: hexColorSchema.optional(),
  fontFamily: z
    .enum(["INTER", "PLUS_JAKARTA_SANS", "PLAYFAIR_DISPLAY", "DM_SANS", "POPPINS"])
    .optional(),
  heroTitle: z.string().trim().max(140).nullable().optional(),
  heroSubtitle: z.string().trim().max(500).nullable().optional(),
  heroCtaText: z.string().trim().max(60).nullable().optional(),
  contactPhone: z.string().trim().max(30).nullable().optional(),
  contactEmail: z.string().trim().email().nullable().optional().or(z.literal("")),
  contactAddress: z.string().trim().max(500).nullable().optional(),
  instagramHandle: z.string().trim().max(60).nullable().optional(),
  showInstagram: z.boolean().optional(),
  tiktokHandle: z.string().trim().max(120).nullable().optional(),
  showTiktok: z.boolean().optional(),
  whatsappContact: z.string().trim().max(60).nullable().optional(),
  showWhatsapp: z.boolean().optional(),
  youtubeHandle: z.string().trim().max(120).nullable().optional(),
  showYoutube: z.boolean().optional(),
  twitchHandle: z.string().trim().max(120).nullable().optional(),
  showTwitch: z.boolean().optional(),
  templatePreset: z
    .enum(["BODEGA", "PASTELERIA", "ROPA", "DELIVERY", "MERCADO", "MINIMAL"])
    .optional(),
  layoutPreset: z
    .enum(["VISUAL_CATEGORIES", "HERO_TAGS", "COMPACT_MOBILE", "CUSTOM_DESIGN"])
    .optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      allowSuspendedRead: true,
    });

    const theme = await prisma.storeTheme.findUnique({
      where: { tenantId: ctx.tenant.id },
    });

    const storeCode = `TUNA-${ctx.tenant.id.slice(0, 6).toUpperCase()}`;

    return NextResponse.json({ theme, storeCode }, { status: 200 });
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
      allowedRoles: ["OWNER", "ADMIN"],
      requiredModule: "CUSTOM_THEME",
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchThemeSchema.parse(rawBody);

    if (parsed.layoutPreset === "CUSTOM_DESIGN") {
      const existingTheme = await prisma.storeTheme.findUnique({
        where: { tenantId: ctx.tenant.id },
        select: { customDesignEnabled: true },
      });
      if (!existingTheme?.customDesignEnabled) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Tu plantilla a la medida aún no ha sido habilitada por TUNA."
        );
      }
    }

    let logoUrl: string | null | undefined;
    if (parsed.logoAssetId !== undefined) {
      if (parsed.logoAssetId === null) {
        logoUrl = null;
      } else {
        const asset = await prisma.mediaAsset.findFirst({
          where: { id: parsed.logoAssetId, tenantId: ctx.tenant.id },
        });
        if (!asset) {
          throw new AppError(422, "VALIDATION_ERROR", "El logo seleccionado no pertenece a esta tienda.");
        }
        logoUrl = asset.thumbUrl;
      }
    }

    let heroBannerUrl: string | null | undefined;
    if (parsed.heroBannerAssetId !== undefined) {
      if (parsed.heroBannerAssetId === null) {
        heroBannerUrl = null;
      } else {
        const asset = await prisma.mediaAsset.findFirst({
          where: { id: parsed.heroBannerAssetId, tenantId: ctx.tenant.id },
        });
        if (!asset) {
          throw new AppError(422, "VALIDATION_ERROR", "El banner seleccionado no pertenece a esta tienda.");
        }
        heroBannerUrl = asset.fullUrl;
      }
    }

    const theme = await prisma.storeTheme.upsert({
      where: { tenantId: ctx.tenant.id },
      update: {
        ...(parsed.logoAssetId !== undefined ? { logoAssetId: parsed.logoAssetId, logoUrl } : {}),
        ...(parsed.heroBannerAssetId !== undefined
          ? { heroBannerAssetId: parsed.heroBannerAssetId, heroBannerUrl }
          : {}),
        ...(parsed.palettePreset !== undefined ? { palettePreset: parsed.palettePreset } : {}),
        ...(parsed.primaryColor !== undefined ? { primaryColor: parsed.primaryColor } : {}),
        ...(parsed.secondaryColor !== undefined ? { secondaryColor: parsed.secondaryColor } : {}),
        ...(parsed.accentColor !== undefined ? { accentColor: parsed.accentColor } : {}),
        ...(parsed.backgroundColor !== undefined ? { backgroundColor: parsed.backgroundColor } : {}),
        ...(parsed.textColor !== undefined ? { textColor: parsed.textColor } : {}),
        ...(parsed.fontFamily !== undefined ? { fontFamily: parsed.fontFamily } : {}),
        ...(parsed.heroTitle !== undefined ? { heroTitle: parsed.heroTitle } : {}),
        ...(parsed.heroSubtitle !== undefined ? { heroSubtitle: parsed.heroSubtitle } : {}),
        ...(parsed.heroCtaText !== undefined ? { heroCtaText: parsed.heroCtaText } : {}),
        ...(parsed.contactPhone !== undefined ? { contactPhone: parsed.contactPhone } : {}),
        ...(parsed.contactEmail !== undefined ? { contactEmail: parsed.contactEmail || null } : {}),
        ...(parsed.contactAddress !== undefined ? { contactAddress: parsed.contactAddress } : {}),
        ...(parsed.instagramHandle !== undefined ? { instagramHandle: parsed.instagramHandle } : {}),
        ...(parsed.showInstagram !== undefined ? { showInstagram: parsed.showInstagram } : {}),
        ...(parsed.tiktokHandle !== undefined ? { tiktokHandle: parsed.tiktokHandle } : {}),
        ...(parsed.showTiktok !== undefined ? { showTiktok: parsed.showTiktok } : {}),
        ...(parsed.whatsappContact !== undefined ? { whatsappContact: parsed.whatsappContact } : {}),
        ...(parsed.showWhatsapp !== undefined ? { showWhatsapp: parsed.showWhatsapp } : {}),
        ...(parsed.youtubeHandle !== undefined ? { youtubeHandle: parsed.youtubeHandle } : {}),
        ...(parsed.showYoutube !== undefined ? { showYoutube: parsed.showYoutube } : {}),
        ...(parsed.twitchHandle !== undefined ? { twitchHandle: parsed.twitchHandle } : {}),
        ...(parsed.showTwitch !== undefined ? { showTwitch: parsed.showTwitch } : {}),
        ...(parsed.templatePreset !== undefined ? { templatePreset: parsed.templatePreset } : {}),
        ...(parsed.layoutPreset !== undefined ? { layoutPreset: parsed.layoutPreset } : {}),
      },
      create: {
        tenantId: ctx.tenant.id,
      },
    });

    return NextResponse.json({ theme }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
