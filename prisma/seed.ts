import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  Country,
  Currency,
  FontFamily,
  ModuleKey,
  PalettePreset,
  PrismaClient,
  Rubro,
  StoreMemberRole,
  TenantStatus,
  WhatsappMessageMode,
} from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import { Pool } from "pg";

const ALL_MODULES: ModuleKey[] = [
  ModuleKey.REPORTS,
  ModuleKey.BULK_IMPORT,
  ModuleKey.MEDIA_LIBRARY,
  ModuleKey.CUSTOM_THEME,
  ModuleKey.CUSTOMERS_CRM,
  ModuleKey.MANUAL_EXCHANGE_RATE,
];

export const SEED_IDS = {
  users: {
    superAdmin: "10000000-0000-4000-8000-000000000001",
    mxOwner: "10000000-0000-4000-8000-000000000002",
    veOwner: "10000000-0000-4000-8000-000000000003",
  },
  tenants: {
    mx: "20000000-0000-4000-8000-000000000001",
    ve: "20000000-0000-4000-8000-000000000002",
  },
  exchangeRateSeed: "30000000-0000-4000-8000-000000000001",
} as const;

async function upsertUserWithCredential(
  prisma: PrismaClient,
  params: {
    id: string;
    email: string;
    name: string;
    password: string;
    role: "admin" | "user";
  }
) {
  const normalizedEmail = params.email.trim().toLowerCase();
  const passwordHash = await hashPassword(params.password);

  const user = await prisma.user.upsert({
    where: { email: normalizedEmail },
    update: {
      name: params.name,
      role: params.role,
      emailVerified: true,
      banned: false,
    },
    create: {
      id: params.id,
      email: normalizedEmail,
      name: params.name,
      role: params.role,
      emailVerified: true,
      banned: false,
    },
  });

  await prisma.account.upsert({
    where: {
      providerId_accountId: {
        providerId: "credential",
        accountId: user.id,
      },
    },
    update: {
      userId: user.id,
      password: passwordHash,
    },
    create: {
      providerId: "credential",
      accountId: user.id,
      userId: user.id,
      password: passwordHash,
    },
  });

  return user;
}

async function seedStoreCatalog(
  prisma: PrismaClient,
  tenantId: string,
  categoriesInput: Array<{ name: string; slug: string; sortOrder: number }>,
  productsInput: Array<{
    categorySlug: string;
    name: string;
    slug: string;
    description: string;
    isFeatured: boolean;
    variants: Array<{
      sku: string;
      name: string;
      price: string;
      compareAtPrice?: string;
      stock: number;
      trackStock?: boolean;
      attributes: Record<string, string>;
    }>;
  }>
) {
  const categoryMap = new Map<string, string>();
  for (const cat of categoriesInput) {
    const saved = await prisma.category.upsert({
      where: { tenantId_slug: { tenantId, slug: cat.slug } },
      update: { name: cat.name, sortOrder: cat.sortOrder, isActive: true },
      create: {
        tenantId,
        name: cat.name,
        slug: cat.slug,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, saved.id);
  }

  for (const prod of productsInput) {
    const categoryId = categoryMap.get(prod.categorySlug) ?? null;
    const savedProduct = await prisma.product.upsert({
      where: { tenantId_slug: { tenantId, slug: prod.slug } },
      update: {
        categoryId,
        name: prod.name,
        description: prod.description,
        isActive: true,
        isFeatured: prod.isFeatured,
      },
      create: {
        tenantId,
        categoryId,
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        isActive: true,
        isFeatured: prod.isFeatured,
      },
    });

    for (const v of prod.variants) {
      await prisma.productVariant.upsert({
        where: { tenantId_sku: { tenantId, sku: v.sku } },
        update: {
          productId: savedProduct.id,
          name: v.name,
          price: v.price,
          compareAtPrice: v.compareAtPrice ?? null,
          stock: v.stock,
          trackStock: v.trackStock ?? true,
          attributes: v.attributes,
          isActive: true,
        },
        create: {
          tenantId,
          productId: savedProduct.id,
          sku: v.sku,
          name: v.name,
          price: v.price,
          compareAtPrice: v.compareAtPrice ?? null,
          stock: v.stock,
          trackStock: v.trackStock ?? true,
          attributes: v.attributes,
          isActive: true,
        },
      });
    }
  }
}

export async function seedDatabase(prisma: PrismaClient) {
  const superAdminEmail =
    process.env.SEED_SUPER_ADMIN_EMAIL ?? "superadmin@tuna.app";
  const superAdminPassword =
    process.env.SEED_SUPER_ADMIN_PASSWORD ?? "ChangeMe_SuperAdmin_2026!";

  const mxOwnerEmail =
    process.env.SEED_MX_OWNER_EMAIL ?? "dueno.mx@tuna.app";
  const mxOwnerPassword =
    process.env.SEED_MX_OWNER_PASSWORD ?? "Despensa_MX_2026!";

  const veOwnerEmail =
    process.env.SEED_VE_OWNER_EMAIL ?? "duena.ve@tuna.app";
  const veOwnerPassword =
    process.env.SEED_VE_OWNER_PASSWORD ?? "DulceHorno_VE_2026!";

  // 1. Platform Super Admin
  await upsertUserWithCredential(prisma, {
    id: SEED_IDS.users.superAdmin,
    email: superAdminEmail,
    name: "TUNA Super Admin",
    password: superAdminPassword,
    role: "admin",
  });

  // 2. Store 1 (Mexico): La Despensa del Barrio
  const mxOwner = await upsertUserWithCredential(prisma, {
    id: SEED_IDS.users.mxOwner,
    email: mxOwnerEmail,
    name: "Carlos Mendoza",
    password: mxOwnerPassword,
    role: "user",
  });

  const mxTenant = await prisma.tenant.upsert({
    where: { slug: "despensa-barrio" },
    update: {
      name: "La Despensa del Barrio",
      country: Country.MX,
      currency: Currency.MXN,
      secondaryCurrency: null,
      rubro: Rubro.TIENDA_GENERAL,
      status: TenantStatus.ACTIVE,
      trialEndsAt: null,
      whatsappPhone: "5215512345678",
      whatsappMessageMode: WhatsappMessageMode.FULL_SUMMARY,
    },
    create: {
      id: SEED_IDS.tenants.mx,
      slug: "despensa-barrio",
      name: "La Despensa del Barrio",
      country: Country.MX,
      currency: Currency.MXN,
      secondaryCurrency: null,
      rubro: Rubro.TIENDA_GENERAL,
      status: TenantStatus.ACTIVE,
      trialEndsAt: null,
      whatsappPhone: "5215512345678",
      whatsappMessageMode: WhatsappMessageMode.FULL_SUMMARY,
      useManualExchangeRate: false,
      storageQuotaBytes: BigInt(104857600),
      storageUsedBytes: BigInt(0),
      nextOrderSeq: 1,
    },
  });

  await prisma.storeMember.upsert({
    where: { tenantId_userId: { tenantId: mxTenant.id, userId: mxOwner.id } },
    update: { role: StoreMemberRole.OWNER, isActive: true },
    create: {
      tenantId: mxTenant.id,
      userId: mxOwner.id,
      role: StoreMemberRole.OWNER,
      isActive: true,
    },
  });

  await prisma.storeTheme.upsert({
    where: { tenantId: mxTenant.id },
    update: {},
    create: {
      tenantId: mxTenant.id,
      palettePreset: PalettePreset.TUNA_FRESH,
      primaryColor: "#0F766E",
      secondaryColor: "#115E59",
      accentColor: "#F59E0B",
      backgroundColor: "#FFFFFF",
      textColor: "#0F172A",
      fontFamily: FontFamily.PLUS_JAKARTA_SANS,
      heroTitle: "Tu despensa fresca todos los días",
      heroSubtitle:
        "Abarrotes selectos, bebidas artesanales y café de altura directo a tu puerta en CDMX.",
      heroCtaText: "Ver catálogo",
      contactPhone: "+52 55 1234 5678",
      contactEmail: "hola@despensabarrio.mx",
      contactAddress: "Col. Narvarte Poniente, CDMX",
      instagramHandle: "@despensabarrio.mx",
    },
  });

  for (const moduleKey of ALL_MODULES) {
    await prisma.storeFeatureFlag.upsert({
      where: { tenantId_moduleKey: { tenantId: mxTenant.id, moduleKey } },
      update: {},
      create: { tenantId: mxTenant.id, moduleKey, enabled: true },
    });
  }

  await seedStoreCatalog(
    prisma,
    mxTenant.id,
    [
      { name: "Despensa", slug: "despensa", sortOrder: 1 },
      { name: "Bebidas", slug: "bebidas", sortOrder: 2 },
      { name: "Snacks", slug: "snacks", sortOrder: 3 },
    ],
    [
      {
        categorySlug: "despensa",
        name: "Arroz Blanco Extra",
        slug: "arroz-blanco-extra",
        description: "Arroz grano largo seleccionado ideal para cocina diaria.",
        isFeatured: true,
        variants: [
          {
            sku: "MX-ARR-1KG",
            name: "Bolsa 1 Kg",
            price: "38.50",
            stock: 40,
            attributes: { presentacion: "1 Kg", empaque: "Bolsa" },
          },
          {
            sku: "MX-ARR-500G",
            name: "Bolsa 500 g",
            price: "21.00",
            stock: 25,
            attributes: { presentacion: "500 g", empaque: "Bolsa" },
          },
        ],
      },
      {
        categorySlug: "bebidas",
        name: "Agua de Jamaica Artesanal",
        slug: "agua-jamaica-artesanal",
        description: "Infusión natural de flor de jamaica ligeramente endulzada.",
        isFeatured: true,
        variants: [
          {
            sku: "MX-JAM-1L",
            name: "Botella 1 L",
            price: "45.00",
            stock: 30,
            attributes: { contenido: "1 L", envase: "Vidrio" },
          },
        ],
      },
      {
        categorySlug: "snacks",
        name: "Totopos de Maíz Azul",
        slug: "totopos-maiz-azul",
        description: "Crujientes totopos horneados de maíz azul criollo.",
        isFeatured: false,
        variants: [
          {
            sku: "MX-TOT-300G",
            name: "Bolsa 300 g",
            price: "52.00",
            stock: 20,
            attributes: { presentacion: "300 g", sabor: "Sal de mar" },
          },
        ],
      },
      {
        categorySlug: "bebidas",
        name: "Café Molido de Altura Chiapas",
        slug: "cafe-altura-chiapas",
        description: "Tueste medio con notas de cacao y nuez tostada.",
        isFeatured: true,
        variants: [
          {
            sku: "MX-CAF-500G",
            name: "Molido 500 g",
            price: "165.00",
            compareAtPrice: "190.00",
            stock: 15,
            attributes: { presentacion: "500 g", tueste: "Medio" },
          },
        ],
      },
    ]
  );

  // 3. Store 2 (Venezuela): Dulce Horno Repostería
  const veOwner = await upsertUserWithCredential(prisma, {
    id: SEED_IDS.users.veOwner,
    email: veOwnerEmail,
    name: "Valentina Rojas",
    password: veOwnerPassword,
    role: "user",
  });

  const veTenant = await prisma.tenant.upsert({
    where: { slug: "dulce-horno" },
    update: {
      name: "Dulce Horno Repostería",
      country: Country.VE,
      currency: Currency.USD,
      secondaryCurrency: Currency.VES,
      rubro: Rubro.REPOSTERIA,
      status: TenantStatus.ACTIVE,
      trialEndsAt: null,
      whatsappPhone: "584141234567",
      whatsappMessageMode: WhatsappMessageMode.FULL_SUMMARY,
    },
    create: {
      id: SEED_IDS.tenants.ve,
      slug: "dulce-horno",
      name: "Dulce Horno Repostería",
      country: Country.VE,
      currency: Currency.USD,
      secondaryCurrency: Currency.VES,
      rubro: Rubro.REPOSTERIA,
      status: TenantStatus.ACTIVE,
      trialEndsAt: null,
      whatsappPhone: "584141234567",
      whatsappMessageMode: WhatsappMessageMode.FULL_SUMMARY,
      useManualExchangeRate: false,
      storageQuotaBytes: BigInt(104857600),
      storageUsedBytes: BigInt(0),
      nextOrderSeq: 1,
    },
  });

  await prisma.storeMember.upsert({
    where: { tenantId_userId: { tenantId: veTenant.id, userId: veOwner.id } },
    update: { role: StoreMemberRole.OWNER, isActive: true },
    create: {
      tenantId: veTenant.id,
      userId: veOwner.id,
      role: StoreMemberRole.OWNER,
      isActive: true,
    },
  });

  await prisma.storeTheme.upsert({
    where: { tenantId: veTenant.id },
    update: {},
    create: {
      tenantId: veTenant.id,
      palettePreset: PalettePreset.WARM_BAKERY,
      primaryColor: "#9D174D",
      secondaryColor: "#BE185D",
      accentColor: "#F59E0B",
      backgroundColor: "#FFFBEB",
      textColor: "#1F2937",
      fontFamily: FontFamily.PLAYFAIR_DISPLAY,
      heroTitle: "Tortas artesanales horneadas cada mañana",
      heroSubtitle:
        "Repostería fresca por encargo y entrega el mismo día en Caracas.",
      heroCtaText: "Ver catálogo",
      contactPhone: "+58 414 123 4567",
      contactEmail: "pedidos@dulcehorno.ve",
      contactAddress: "Las Mercedes, Caracas",
      instagramHandle: "@dulcehorno.ve",
    },
  });

  for (const moduleKey of ALL_MODULES) {
    await prisma.storeFeatureFlag.upsert({
      where: { tenantId_moduleKey: { tenantId: veTenant.id, moduleKey } },
      update: {},
      create: { tenantId: veTenant.id, moduleKey, enabled: true },
    });
  }

  await seedStoreCatalog(
    prisma,
    veTenant.id,
    [
      { name: "Tortas Clásicas", slug: "tortas-clasicas", sortOrder: 1 },
      { name: "Postres Fríos", slug: "postres-frios", sortOrder: 2 },
      { name: "Cupcakes y Galletas", slug: "cupcakes-galletas", sortOrder: 3 },
    ],
    [
      {
        categorySlug: "tortas-clasicas",
        name: "Torta Tres Leches",
        slug: "torta-tres-leches",
        description:
          "Bizcocho esponjoso bañado en mezcla de tres leches y merengue suizo.",
        isFeatured: true,
        variants: [
          {
            sku: "VE-TTL-12P",
            name: "Mediana 12 porciones",
            price: "28.00",
            stock: 8,
            attributes: { sabor: "Tres Leches", porciones: "12", relleno: "Merengue" },
          },
          {
            sku: "VE-TTL-20P",
            name: "Grande 20 porciones",
            price: "42.00",
            stock: 5,
            attributes: { sabor: "Tres Leches", porciones: "20", relleno: "Merengue" },
          },
        ],
      },
      {
        categorySlug: "tortas-clasicas",
        name: "Torta de Chocolate y Arequipe",
        slug: "torta-chocolate-arequipe",
        description: "Doble capa de cacao venezolano con relleno cremoso de arequipe.",
        isFeatured: true,
        variants: [
          {
            sku: "VE-TCA-12P",
            name: "12 porciones",
            price: "32.00",
            compareAtPrice: "36.00",
            stock: 6,
            attributes: { sabor: "Chocolate", porciones: "12", relleno: "Arequipe" },
          },
        ],
      },
      {
        categorySlug: "postres-frios",
        name: "Marquesa de Chocolate y Almendras",
        slug: "marquesa-almendras",
        description:
          "Capas de galleta María y ganache de chocolate oscuro con almendras tostadas.",
        isFeatured: true,
        variants: [
          {
            sku: "VE-MAR-8P",
            name: "Familiar 8 porciones",
            price: "18.50",
            stock: 10,
            attributes: { sabor: "Chocolate", porciones: "8", topping: "Almendras" },
          },
        ],
      },
      {
        categorySlug: "cupcakes-galletas",
        name: "Caja de Cupcakes Surtidos",
        slug: "caja-cupcakes-surtidos",
        description:
          "Surtido artesanal de vainilla bourbon y red velvet con frosting de queso crema.",
        isFeatured: false,
        variants: [
          {
            sku: "VE-CUP-6U",
            name: "Caja x6 unidades",
            price: "12.00",
            stock: 14,
            attributes: { sabor: "Vainilla y Red Velvet", unidades: "6" },
          },
        ],
      },
    ]
  );

  // 4. Initial ExchangeRate Baseline (USD/VES)
  await prisma.exchangeRate.upsert({
    where: { id: SEED_IDS.exchangeRateSeed },
    update: {},
    create: {
      id: SEED_IDS.exchangeRateSeed,
      baseCurrency: Currency.USD,
      quoteCurrency: Currency.VES,
      rate: "930.003200",
      source: "manual_seed",
      sourceUpdatedAt: new Date("2026-12-01T00:00:00.000Z"),
      fetchedAt: new Date("2026-12-01T00:00:00.000Z"),
      rawPayload: {
        seeded: true,
        note: "Baseline BCV deterministic seed",
      },
    },
  });

  return {
    superAdmin: superAdminEmail,
    stores: ["despensa-barrio", "dulce-horno"],
    exchangeRateBaseline: "930.003200",
  };
}

async function runCliSeed() {
  const pool = new Pool({
    connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const result = await seedDatabase(prisma);
    console.log("[TUNA Seed] Completed successfully:", result);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

const isExecutedAsScript =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  process.argv[1].replace(/\\/g, "/").endsWith("prisma/seed.ts");

if (isExecutedAsScript) {
  runCliSeed().catch((err) => {
    console.error("[TUNA Seed] Failed:", err);
    process.exit(1);
  });
}
