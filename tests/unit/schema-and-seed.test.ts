import fs from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { seedDatabase } from "../../prisma/seed";

function createInMemorySeedPrisma() {
  const users = new Map<string, Record<string, unknown>>();
  const accounts = new Map<string, Record<string, unknown>>();
  const tenants = new Map<string, Record<string, unknown>>();
  const storeMembers = new Map<string, Record<string, unknown>>();
  const storeThemes = new Map<string, Record<string, unknown>>();
  const featureFlags = new Map<string, Record<string, unknown>>();
  const categories = new Map<string, Record<string, unknown>>();
  const products = new Map<string, Record<string, unknown>>();
  const variants = new Map<string, Record<string, unknown>>();
  const exchangeRates = new Map<string, Record<string, unknown>>();

  let seq = 1;
  const nextUuid = () => `90000000-0000-4000-8000-${String(seq++).padStart(12, "0")}`;

  const client = {
    user: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { email: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = users.get(where.email);
        if (existing) {
          const updated = { ...existing, ...update };
          users.set(where.email, updated);
          return updated;
        }
        const created = { ...create, id: create.id ?? nextUuid() };
        users.set(where.email, created);
        return created;
      },
    },
    account: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { providerId_accountId: { providerId: string; accountId: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.providerId_accountId.providerId}:${where.providerId_accountId.accountId}`;
        const existing = accounts.get(key);
        if (existing) {
          const updated = { ...existing, ...update };
          accounts.set(key, updated);
          return updated;
        }
        const created = { id: nextUuid(), ...create };
        accounts.set(key, created);
        return created;
      },
    },
    tenant: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { slug: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = tenants.get(where.slug);
        if (existing) {
          const updated = { ...existing, ...update };
          tenants.set(where.slug, updated);
          return updated;
        }
        const created = { ...create, id: create.id ?? nextUuid() };
        tenants.set(where.slug, created);
        return created;
      },
    },
    storeMember: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { tenantId_userId: { tenantId: string; userId: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.tenantId_userId.tenantId}:${where.tenantId_userId.userId}`;
        const existing = storeMembers.get(key);
        if (existing) {
          const updated = { ...existing, ...update };
          storeMembers.set(key, updated);
          return updated;
        }
        const created = { id: nextUuid(), ...create };
        storeMembers.set(key, created);
        return created;
      },
    },
    storeTheme: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { tenantId: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = storeThemes.get(where.tenantId);
        if (existing) {
          const updated = { ...existing, ...update };
          storeThemes.set(where.tenantId, updated);
          return updated;
        }
        const created = { id: nextUuid(), ...create };
        storeThemes.set(where.tenantId, created);
        return created;
      },
    },
    storeFeatureFlag: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { tenantId_moduleKey: { tenantId: string; moduleKey: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.tenantId_moduleKey.tenantId}:${where.tenantId_moduleKey.moduleKey}`;
        const existing = featureFlags.get(key);
        if (existing) {
          const updated = { ...existing, ...update };
          featureFlags.set(key, updated);
          return updated;
        }
        const created = { id: nextUuid(), ...create };
        featureFlags.set(key, created);
        return created;
      },
    },
    category: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { tenantId_slug: { tenantId: string; slug: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.tenantId_slug.tenantId}:${where.tenantId_slug.slug}`;
        const existing = categories.get(key);
        if (existing) {
          const updated = { ...existing, ...update };
          categories.set(key, updated);
          return updated;
        }
        const created = { id: nextUuid(), ...create };
        categories.set(key, created);
        return created;
      },
    },
    product: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { tenantId_slug: { tenantId: string; slug: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.tenantId_slug.tenantId}:${where.tenantId_slug.slug}`;
        const existing = products.get(key);
        if (existing) {
          const updated = { ...existing, ...update };
          products.set(key, updated);
          return updated;
        }
        const created = { id: nextUuid(), ...create };
        products.set(key, created);
        return created;
      },
    },
    productVariant: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { tenantId_sku: { tenantId: string; sku: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.tenantId_sku.tenantId}:${where.tenantId_sku.sku}`;
        const existing = variants.get(key);
        if (existing) {
          const updated = { ...existing, ...update };
          variants.set(key, updated);
          return updated;
        }
        const created = { id: nextUuid(), ...create };
        variants.set(key, created);
        return created;
      },
    },
    exchangeRate: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { id: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = exchangeRates.get(where.id);
        if (existing) {
          const updated = { ...existing, ...update };
          exchangeRates.set(where.id, updated);
          return updated;
        }
        const created = { ...create };
        exchangeRates.set(where.id, created);
        return created;
      },
    },
  };

  return {
    client: client as unknown as PrismaClient,
    counts: () => ({
      users: users.size,
      accounts: accounts.size,
      tenants: tenants.size,
      storeMembers: storeMembers.size,
      storeThemes: storeThemes.size,
      featureFlags: featureFlags.size,
      categories: categories.size,
      products: products.size,
      variants: variants.size,
      exchangeRates: exchangeRates.size,
    }),
  };
}

describe("F5 Canonical Prisma Schema & Deterministic Idempotent Seed", () => {
  it("contains all 14 enums, 19 models, mandatory tenantId on business tables, and zero Float columns", () => {
    const schemaPath = path.resolve(process.cwd(), "prisma", "schema.prisma");
    const schema = fs.readFileSync(schemaPath, "utf8");

    const enumMatches = [...schema.matchAll(/^enum\s+(\w+)\s+\{/gm)].map((m) => m[1]);
    expect(enumMatches).toHaveLength(14);

    const modelMatches = [...schema.matchAll(/^model\s+(\w+)\s+\{([\s\S]*?)^\}/gm)];
    expect(modelMatches).toHaveLength(19);

    // Never use Float for money or rates
    expect(schema).not.toMatch(/\bFloat\b/);

    const tenantScopedModels = [
      "StoreMember",
      "StoreTheme",
      "StoreFeatureFlag",
      "Category",
      "Product",
      "ProductVariant",
      "MediaAsset",
      "Customer",
      "Order",
      "OrderItem",
      "InventoryMovement",
      "AuditLog",
      "StoreMessage",
    ];

    for (const modelName of tenantScopedModels) {
      const match = modelMatches.find((m) => m[1] === modelName);
      expect(match, `Model ${modelName} must exist`).toBeDefined();
      const body = match![2];
      expect(body).toContain('@map("tenant_id") @db.Uuid');
      if (modelName === "AuditLog") {
        expect(body).toContain("tenantId             String?");
      } else {
        expect(body).toMatch(/tenantId\s+String\s+@map\("tenant_id"\)/);
        expect(body).toMatch(/@@(index|unique)\(\[tenantId/);
      }
    }
  });

  it("executes seedDatabase idempotently twice with identical deterministic entity counts", async () => {
    const mock = createInMemorySeedPrisma();

    await seedDatabase(mock.client);
    const firstCounts = mock.counts();
    expect(firstCounts).toEqual({
      users: 3,
      accounts: 3,
      tenants: 2,
      storeMembers: 2,
      storeThemes: 2,
      featureFlags: 12,
      categories: 6,
      products: 8,
      variants: 10,
      exchangeRates: 1,
    });

    await seedDatabase(mock.client);
    const secondCounts = mock.counts();
    expect(secondCounts).toEqual(firstCounts);
  });
});
