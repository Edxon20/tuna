import { describe, expect, it, vi } from "vitest";
import {
  BcvPrismaLike,
  BcvUnavailableError,
  convertUsdToVes,
  cromStudioBcvSchema,
  dolarApiBcvSchema,
  formatCurrency,
  formatOrderAmounts,
  freezeOrderCurrencySnapshot,
  getCountryConfig,
  getOrRefreshBcvRate,
  isIdTypeAllowedForCountry,
  resolveEffectiveRateForTenant,
  roundCurrency,
} from "@/lib/currency";

function createInMemoryBcvPrisma(initialRows: Array<{
  id: string;
  rate: string;
  source: "dolarapi_bcv" | "cromstudio_bcv" | "manual_seed";
  sourceUpdatedAt: Date | null;
  fetchedAt: Date;
}> = []): BcvPrismaLike & { rows: typeof initialRows } {
  const rows = [...initialRows];
  return {
    rows,
    exchangeRate: {
      findFirst: async () => {
        if (rows.length === 0) return null;
        const sorted = [...rows].sort(
          (a, b) => b.fetchedAt.getTime() - a.fetchedAt.getTime()
        );
        const top = sorted[0];
        return {
          ...top,
          baseCurrency: "USD",
          quoteCurrency: "VES",
        };
      },
      create: async ({ data }) => {
        const created = {
          id: `rate-${rows.length + 1}`,
          baseCurrency: "USD" as const,
          quoteCurrency: "VES" as const,
          rate: data.rate,
          source: data.source,
          sourceUpdatedAt: data.sourceUpdatedAt,
          fetchedAt: data.fetchedAt ?? new Date(),
        };
        rows.push(created);
        return created;
      },
    },
    storeFeatureFlag: {
      findUnique: async () => ({ enabled: true }),
    },
  };
}

describe("F8 3-Layer BCV Engine & Currency Helpers", () => {
  it("validates verified primary and fallback BCV API JSON payloads including 6-digit fractional ISO timestamps", () => {
    const primary = dolarApiBcvSchema.safeParse({
      moneda: "USD",
      fuente: "oficial",
      promedio: 930.0032,
      fechaActualizacion: "2026-12-01T00:00:00-04:00",
    });
    expect(primary.success).toBe(true);

    const fallback = cromStudioBcvSchema.safeParse({
      fuente: "BCV_DB",
      tasas: { USD: 930.0032, EUR: 1012.51 },
      actualizado_el: "2026-12-01T08:05:02.793289-04:00",
    });
    expect(fallback.success).toBe(true);
  });

  it("uses fresh DB cache (<4h) without calling external APIs", async () => {
    const now = new Date("2026-12-02T12:00:00.000Z");
    const db = createInMemoryBcvPrisma([
      {
        id: "cached-1",
        rate: "930.003200",
        source: "dolarapi_bcv",
        sourceUpdatedAt: new Date("2026-12-02T08:00:00.000Z"),
        fetchedAt: new Date("2026-12-02T10:30:00.000Z"), // 90m ago
      },
    ]);
    const fetchMock = vi.fn();

    const result = await getOrRefreshBcvRate(
      { forceRefresh: false },
      { prisma: db, fetchFn: fetchMock as unknown as typeof fetch, now: () => now }
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.rate).toBe("930.003200");
    expect(result.source).toBe("dolarapi_bcv");
    expect(result.isStale).toBe(false);
  });

  it("falls back to cromstudio_bcv when primary fails and persists new rate", async () => {
    const now = new Date("2026-12-02T12:00:00.000Z");
    const db = createInMemoryBcvPrisma();
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("Primary timeout"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            fuente: "BCV_DB",
            tasas: { USD: 932.5 },
            actualizado_el: "2026-12-02T08:05:02.793289-04:00",
          }),
          { status: 200 }
        )
      );

    const result = await getOrRefreshBcvRate(
      { forceRefresh: false },
      { prisma: db, fetchFn: fetchMock as unknown as typeof fetch, now: () => now }
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.source).toBe("cromstudio_bcv");
    expect(result.rate).toBe("932.500000");
    expect(result.isStale).toBe(false);
    expect(db.rows).toHaveLength(1);
  });

  it("returns stale cached rate when cache is expired and both APIs fail", async () => {
    const now = new Date("2026-12-02T18:00:00.000Z");
    const db = createInMemoryBcvPrisma([
      {
        id: "seed-1",
        rate: "930.003200",
        source: "manual_seed",
        sourceUpdatedAt: new Date("2026-12-01T00:00:00.000Z"),
        fetchedAt: new Date("2026-12-01T00:00:00.000Z"),
      },
    ]);
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network down"));

    const result = await getOrRefreshBcvRate(
      { forceRefresh: false, strictLive: false },
      { prisma: db, fetchFn: fetchMock as unknown as typeof fetch, now: () => now }
    );

    expect(result.rate).toBe("930.003200");
    expect(result.source).toBe("manual_seed");
    expect(result.isStale).toBe(true);
  });

  it("throws BcvUnavailableError when DB is empty and both live APIs fail", async () => {
    const db = createInMemoryBcvPrisma();
    const fetchMock = vi.fn().mockRejectedValue(new Error("Offline"));

    await expect(
      getOrRefreshBcvRate(
        {},
        { prisma: db, fetchFn: fetchMock as unknown as typeof fetch }
      )
    ).rejects.toBeInstanceOf(BcvUnavailableError);
  });

  it("enforces Layer 2 manual override only for VE when MANUAL_EXCHANGE_RATE flag is enabled", async () => {
    const now = new Date("2026-12-02T12:00:00.000Z");
    const db = createInMemoryBcvPrisma([
      {
        id: "cached-1",
        rate: "930.003200",
        source: "dolarapi_bcv",
        sourceUpdatedAt: now,
        fetchedAt: now,
      },
    ]);

    const mxRate = await resolveEffectiveRateForTenant(
      {
        id: "t-mx",
        country: "MX",
        useManualExchangeRate: true,
        manualExchangeRate: "20.000000",
        updatedAt: now,
      },
      {},
      { prisma: db, now: () => now }
    );
    expect(mxRate).toBeNull();

    const veManual = await resolveEffectiveRateForTenant(
      {
        id: "t-ve",
        country: "VE",
        useManualExchangeRate: true,
        manualExchangeRate: "950.125000",
        updatedAt: now,
      },
      { manualRateFlagEnabled: true },
      { prisma: db, now: () => now }
    );
    expect(veManual?.source).toBe("tenant_manual_override");
    expect(veManual?.rate).toBe("950.125000");
    expect(veManual?.isManualOverride).toBe(true);

    const veFlagDisabled = await resolveEffectiveRateForTenant(
      {
        id: "t-ve",
        country: "VE",
        useManualExchangeRate: true,
        manualExchangeRate: "950.125000",
        updatedAt: now,
      },
      { manualRateFlagEnabled: false },
      { prisma: db, now: () => now }
    );
    expect(veFlagDisabled?.source).toBe("dolarapi_bcv");
    expect(veFlagDisabled?.isManualOverride).toBe(false);
  });

  it("freezes Layer 3 order snapshot and formats MXN, USD, and Bs. (VES) deterministically", async () => {
    const now = new Date("2026-12-02T12:00:00.000Z");
    const db = createInMemoryBcvPrisma([
      {
        id: "cached-1",
        rate: "930.003200",
        source: "dolarapi_bcv",
        sourceUpdatedAt: now,
        fetchedAt: now,
      },
    ]);

    const snapshot = await freezeOrderCurrencySnapshot(
      {
        id: "t-ve",
        country: "VE",
        currency: "USD",
        secondaryCurrency: "VES",
        useManualExchangeRate: false,
        manualExchangeRate: null,
        updatedAt: now,
      },
      24,
      { manualRateFlagEnabled: true },
      { prisma: db, now: () => now }
    );

    expect(snapshot).toEqual({
      currency: "USD",
      secondaryCurrency: "VES",
      exchangeRateSnapshot: "930.003200",
      exchangeRateSource: "dolarapi_bcv",
      totalSecondaryAmount: "22320.08",
    });

    expect(convertUsdToVes(24, 930.0032)).toBe(22320.08);
    expect(formatCurrency(1250.5, "MXN")).toBe("$1,250.50");
    expect(formatCurrency(24, "USD")).toBe("$24.00");
    expect(formatCurrency(22320.08, "VES")).toBe("Bs. 22.320,08");

    expect(
      formatOrderAmounts({
        amount: 24,
        currency: "USD",
        secondaryCurrency: "VES",
        exchangeRateSnapshot: 930.0032,
      })
    ).toEqual({
      primaryFormatted: "$24.00",
      secondaryAmount: "22320.08",
      secondaryFormatted: "Bs. 22.320,08",
    });

    expect(getCountryConfig("MX").timezone).toBe("America/Mexico_City");
    expect(getCountryConfig("VE").timezone).toBe("America/Caracas");
    expect(isIdTypeAllowedForCountry("VE", "CEDULA")).toBe(true);
    expect(isIdTypeAllowedForCountry("VE", "CURP")).toBe(false);
    expect(isIdTypeAllowedForCountry("MX", "RFC")).toBe(true);
  });

  it("avoids IEEE-754 rounding drift on .xx5 boundary amounts using Decimal ROUND_HALF_UP", () => {
    expect(roundCurrency(1000.005)).toBe(1000.01);
    expect(roundCurrency("1000.005")).toBe(1000.01);
    expect(roundCurrency(1.005)).toBe(1.01);
    expect(roundCurrency(2.675)).toBe(2.68);
    expect(roundCurrency(19.995)).toBe(20);

    expect(convertUsdToVes(19.995, 930.0032)).toBe(18595.41);
    expect(convertUsdToVes("0.01", "930.500000")).toBe(9.31);
    expect(convertUsdToVes("1.005", "1.000000")).toBe(1.01);
    expect(convertUsdToVes("10.005", "100.000000")).toBe(1000.5);
  });

  it("lazily initializes Prisma without throwing at import time when DATABASE_URL is unset", async () => {
    const prevUrl = process.env.DATABASE_URL;
    const g = globalThis as { __tunaPool?: unknown; __tunaPrisma?: unknown };
    const prevPool = g.__tunaPool;
    const prevPrisma = g.__tunaPrisma;

    try {
      delete process.env.DATABASE_URL;
      delete g.__tunaPool;
      delete g.__tunaPrisma;
      vi.resetModules();

      const dbModule = await import("@/lib/db/prisma");
      expect(() => dbModule.getPrisma()).toThrow(
        "DATABASE_URL environment variable is not defined."
      );
      expect(() => (dbModule.prisma as unknown as { tenant: unknown }).tenant).toThrow(
        "DATABASE_URL environment variable is not defined."
      );
    } finally {
      if (prevUrl === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = prevUrl;
      }
      if (prevPool !== undefined) g.__tunaPool = prevPool;
      if (prevPrisma !== undefined) g.__tunaPrisma = prevPrisma;
    }
  });
});
