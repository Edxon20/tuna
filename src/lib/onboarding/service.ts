import {
  Country,
  ModuleKey,
  Rubro,
  StoreMemberRole,
  TenantStatus,
  WhatsappMessageMode,
} from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { writeAuditLog } from "@/lib/auth/audit";
import { getCountryConfig } from "@/lib/currency/countries";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/http/errors";
import { RUBRO_SEEDS } from "@/lib/onboarding/rubros";
import { generateStoreCode } from "@/lib/tenant/store-code";
import {
  isReservedSlug,
  normalizeWhatsappDigits,
  slugFormatSchema,
} from "@/lib/validation/slug";

const ALL_MODULES: ModuleKey[] = [
  ModuleKey.REPORTS,
  ModuleKey.BULK_IMPORT,
  ModuleKey.MEDIA_LIBRARY,
  ModuleKey.CUSTOM_THEME,
  ModuleKey.CUSTOMERS_CRM,
  ModuleKey.MANUAL_EXCHANGE_RATE,
];

export const onboardingBodySchema = z.object({
  ownerName: z.string().trim().min(2, "Ingresa tu nombre completo.").max(120).optional(),
  email: z.string().trim().email("Correo inválido.").toLowerCase().optional(),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(128).optional(),
  storeName: z.string().trim().min(2, "Ingresa el nombre de tu tienda.").max(120),
  slug: slugFormatSchema,
  country: z.enum(["MX", "VE"]),
  whatsappPhone: z.string().trim().min(8, "Ingresa un número de WhatsApp válido.").max(24),
  rubro: z.enum(["TIENDA_GENERAL", "REPOSTERIA", "ROPA_MODA", "DESDE_CERO"]),
});

export type OnboardingInput = z.infer<typeof onboardingBodySchema>;

export async function checkSlugAvailability(rawSlug: string): Promise<{
  slug: string;
  available: boolean;
  reason: "RESERVED" | "TAKEN" | null;
}> {
  const parsed = slugFormatSchema.parse(rawSlug);
  if (isReservedSlug(parsed)) {
    return { slug: parsed, available: false, reason: "RESERVED" };
  }
  const existing = await prisma.tenant.findUnique({
    where: { slug: parsed },
    select: { id: true },
  });
  if (existing) {
    return { slug: parsed, available: false, reason: "TAKEN" };
  }
  return { slug: parsed, available: true, reason: null };
}

export async function createTenantOnboarding(
  input: OnboardingInput,
  requestHeaders?: Headers
) {
  if (isReservedSlug(input.slug)) {
    throw new AppError(409, "SLUG_RESERVED", "Este slug está reservado por la plataforma.");
  }

  const sessionData = requestHeaders
    ? await auth.api.getSession({ headers: requestHeaders }).catch(() => null)
    : null;
  const sessionUser = sessionData?.user ?? null;

  if (!sessionUser && (!input.ownerName || !input.email || !input.password)) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      "Debes iniciar sesión con Google o completar nombre, correo y contraseña."
    );
  }

  const normalizedPhone = normalizeWhatsappDigits(input.whatsappPhone, input.country as Country);
  if (!/^\d{10,15}$/.test(normalizedPhone)) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      "El número de WhatsApp no tiene un formato válido.",
      { fieldErrors: { whatsappPhone: ["Ingresa un número válido con código de país o local."] } }
    );
  }

  const existingSlug = await prisma.tenant.findUnique({
    where: { slug: input.slug },
    select: { id: true },
  });
  if (existingSlug) {
    throw new AppError(409, "SLUG_TAKEN", "Ya existe una tienda registrada con este slug.");
  }

  if (!sessionUser && input.email) {
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existingUser) {
      throw new AppError(
        409,
        "CONFLICT",
        "Ya existe una cuenta registrada con este correo electrónico."
      );
    }
  }

  const passwordHash = !sessionUser && input.password ? await hashPassword(input.password) : null;
  const countryConfig = getCountryConfig(input.country as Country);
  const rubroSeed = RUBRO_SEEDS[input.rubro as Rubro];
  const trialEndsAt = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);

  const created = await prisma.$transaction(async (tx) => {
    const user = sessionUser
      ? await tx.user.findUniqueOrThrow({ where: { id: sessionUser.id } })
      : await tx.user.create({
          data: {
            name: input.ownerName!,
            email: input.email!,
            role: "user",
            emailVerified: true,
            banned: false,
          },
        });

    if (!sessionUser && passwordHash) {
      await tx.account.create({
        data: {
          providerId: "credential",
          accountId: user.id,
          userId: user.id,
          password: passwordHash,
        },
      });
    }

    const tenant = await tx.tenant.create({
      data: {
        slug: input.slug,
        storeCode: generateStoreCode(),
        name: input.storeName,
        country: input.country as Country,
        currency: countryConfig.currency,
        secondaryCurrency: countryConfig.secondaryCurrency,
        rubro: input.rubro as Rubro,
        status: TenantStatus.TRIAL,
        trialEndsAt,
        whatsappPhone: normalizedPhone,
        whatsappMessageMode: WhatsappMessageMode.FULL_SUMMARY,
        useManualExchangeRate: false,
        storageQuotaBytes: BigInt(104857600),
        storageUsedBytes: BigInt(0),
        nextOrderSeq: 1,
      },
    });

    await tx.storeMember.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        role: StoreMemberRole.OWNER,
        isActive: true,
      },
    });

    await tx.storeTheme.create({
      data: {
        tenantId: tenant.id,
        ...rubroSeed.theme,
        contactPhone: normalizedPhone,
        contactEmail: user.email,
      },
    });

    await tx.storeFeatureFlag.createMany({
      data: ALL_MODULES.map((moduleKey) => ({
        tenantId: tenant.id,
        moduleKey,
        enabled: true,
      })),
    });

    const categoryMap = new Map<string, string>();
    for (const cat of rubroSeed.categories) {
      const createdCat = await tx.category.create({
        data: {
          tenantId: tenant.id,
          name: cat.name,
          slug: cat.slug,
          sortOrder: cat.sortOrder,
          isActive: true,
        },
      });
      categoryMap.set(cat.slug, createdCat.id);
    }

    const shortTenantCode = tenant.id.slice(0, 4).toUpperCase();
    for (const prod of rubroSeed.products) {
      const createdProd = await tx.product.create({
        data: {
          tenantId: tenant.id,
          categoryId: categoryMap.get(prod.categorySlug) ?? null,
          name: prod.name,
          slug: prod.slug,
          description: prod.description,
          isActive: true,
          isFeatured: prod.isFeatured,
        },
      });

      for (const variant of prod.variants) {
        await tx.productVariant.create({
          data: {
            tenantId: tenant.id,
            productId: createdProd.id,
            sku: `${variant.skuPrefix}-${shortTenantCode}`,
            name: variant.name,
            price: input.country === "MX" ? variant.priceMx : variant.priceVe,
            stock: variant.stock,
            trackStock: true,
            attributes: variant.attributes,
            isActive: true,
          },
        });
      }
    }

    return { user, tenant };
  });

  await writeAuditLog(prisma, {
    tenantId: created.tenant.id,
    actorUserId: created.user.id,
    action: "TENANT_ONBOARDED",
    entityType: "Tenant",
    entityId: created.tenant.id,
    metadata: {
      slug: created.tenant.slug,
      country: created.tenant.country,
      rubro: created.tenant.rubro,
    },
  });

  if (!sessionUser && input.email && input.password && requestHeaders) {
    try {
      await auth.api.signInEmail({
        body: { email: input.email, password: input.password },
        headers: requestHeaders,
      });
    } catch {
      // Session cookie creation is best-effort if headers are synthetic
    }
  }

  return {
    tenant: {
      id: created.tenant.id,
      slug: created.tenant.slug,
      name: created.tenant.name,
      country: created.tenant.country,
      currency: created.tenant.currency,
      secondaryCurrency: created.tenant.secondaryCurrency,
      rubro: created.tenant.rubro,
      status: created.tenant.status,
    },
    redirectUrl: `/admin/${created.tenant.slug}`,
  };
}
