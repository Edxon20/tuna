import type {
  Country,
  Currency,
  ExchangeRateSource,
  OrderExchangeRateSource,
  Prisma,
} from "@prisma/client";
import { z } from "zod";
import { prisma as defaultPrisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/http/errors";
import { convertUsdToVes } from "./format";

const ISO_DATETIME_WITH_OFFSET_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const isoDatetimeWithOffsetSchema = z
  .string()
  .refine(
    (v) => ISO_DATETIME_WITH_OFFSET_REGEX.test(v) && !Number.isNaN(Date.parse(v)),
    "Invalid ISO 8601 timestamp with timezone offset"
  );

export const dolarApiBcvSchema = z.object({
  moneda: z.enum(["USD", "EUR"]),
  fuente: z.literal("oficial"),
  promedio: z.number().finite().positive(),
  fechaActualizacion: isoDatetimeWithOffsetSchema,
});

export const cromStudioBcvSchema = z.object({
  fuente: z.string().min(1),
  tasas: z.object({
    USD: z.number().finite().positive(),
    EUR: z.number().finite().positive().optional(),
  }),
  actualizado_el: isoDatetimeWithOffsetSchema,
});

export const DEFAULT_BCV_PRIMARY_URL = "https://ve.dolarapi.com/v1/dolares/oficial";
export const DEFAULT_BCV_EUR_PRIMARY_URL = "https://ve.dolarapi.com/v1/euros/oficial";
export const DEFAULT_BCV_FALLBACK_URL = "https://datos.cromstudio.com.ve/tasa";
export const BCV_TIMEOUT_MS = 4000;
export const DEFAULT_BCV_CACHE_TTL_MINUTES = 240;

export class BcvUnavailableError extends AppError {
  constructor(message = "No se pudo obtener la tasa BCV y no existe caché disponible.") {
    super(500, "BCV_UNAVAILABLE", message);
    this.name = "BcvUnavailableError";
  }
}

export interface BcvRateResult {
  baseCurrency: "USD" | "EUR";
  quoteCurrency: "VES";
  rate: string;
  rateNumber: number;
  source: ExchangeRateSource;
  sourceUpdatedAt: string | null;
  fetchedAt: string;
  isStale: boolean;
}

export interface EffectiveRateResult {
  baseCurrency: "USD" | "EUR";
  quoteCurrency: "VES";
  rate: string;
  rateNumber: number;
  source: OrderExchangeRateSource;
  sourceUpdatedAt: string | null;
  fetchedAt: string;
  isStale: boolean;
  isManualOverride: boolean;
}

export interface BcvPrismaLike {
  exchangeRate: {
    findFirst: (args: {
      where: { baseCurrency: "USD" | "EUR"; quoteCurrency: "VES" };
      orderBy: { fetchedAt: "desc" };
    }) => Promise<{
      id: string;
      baseCurrency: Currency;
      quoteCurrency: Currency;
      rate: { toString(): string } | number | string;
      source: ExchangeRateSource;
      sourceUpdatedAt: Date | null;
      fetchedAt: Date;
    } | null>;
    create: (args: {
      data: {
        baseCurrency: "USD" | "EUR";
        quoteCurrency: "VES";
        rate: string;
        source: ExchangeRateSource;
        sourceUpdatedAt: Date | null;
        fetchedAt?: Date;
        rawPayload: Prisma.InputJsonValue;
      };
    }) => Promise<{
      id: string;
      baseCurrency: Currency;
      quoteCurrency: Currency;
      rate: { toString(): string } | number | string;
      source: ExchangeRateSource;
      sourceUpdatedAt: Date | null;
      fetchedAt: Date;
    }>;
  };
  storeFeatureFlag?: {
    findUnique: (args: {
      where: {
        tenantId_moduleKey: {
          tenantId: string;
          moduleKey: "MANUAL_EXCHANGE_RATE";
        };
      };
    }) => Promise<{ enabled: boolean } | null>;
  };
}

export interface BcvServiceDeps {
  prisma?: BcvPrismaLike;
  fetchFn?: typeof fetch;
  now?: () => Date;
  primaryUrl?: string;
  fallbackUrl?: string;
  ttlMinutes?: number;
}

function getBcvPrimaryUrl(deps?: BcvServiceDeps, baseCurrency: "USD" | "EUR" = "USD"): string {
  if (baseCurrency === "EUR") {
    return deps?.primaryUrl ?? process.env.BCV_EUR_PRIMARY_API_URL ?? DEFAULT_BCV_EUR_PRIMARY_URL;
  }
  return deps?.primaryUrl ?? process.env.BCV_PRIMARY_API_URL ?? DEFAULT_BCV_PRIMARY_URL;
}

function getBcvFallbackUrl(deps?: BcvServiceDeps): string {
  return deps?.fallbackUrl ?? process.env.BCV_FALLBACK_API_URL ?? DEFAULT_BCV_FALLBACK_URL;
}

function getBcvTtlMs(deps?: BcvServiceDeps): number {
  const raw = deps?.ttlMinutes ?? Number(process.env.BCV_CACHE_TTL_MINUTES ?? DEFAULT_BCV_CACHE_TTL_MINUTES);
  const minutes = Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_BCV_CACHE_TTL_MINUTES;
  return minutes * 60 * 1000;
}

function formatRateResult(
  row: {
    rate: { toString(): string } | number | string;
    source: ExchangeRateSource;
    sourceUpdatedAt: Date | null;
    fetchedAt: Date;
  },
  isStale: boolean,
  baseCurrency: "USD" | "EUR" = "USD"
): BcvRateResult {
  const numericRate = Number(row.rate.toString());
  return {
    baseCurrency,
    quoteCurrency: "VES",
    rate: numericRate.toFixed(6),
    rateNumber: numericRate,
    source: row.source,
    sourceUpdatedAt: row.sourceUpdatedAt ? row.sourceUpdatedAt.toISOString() : null,
    fetchedAt: row.fetchedAt.toISOString(),
    isStale,
  };
}

async function fetchJsonWithTimeout(
  url: string,
  fetchFn: typeof fetch
): Promise<unknown> {
  const response = await fetchFn(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(BCV_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }
  return response.json();
}

export async function fetchLiveBcvRate(
  deps?: BcvServiceDeps,
  baseCurrency: "USD" | "EUR" = "USD"
): Promise<{
  rate: string;
  source: Extract<ExchangeRateSource, "dolarapi_bcv" | "cromstudio_bcv">;
  sourceUpdatedAt: Date;
  rawPayload: Prisma.InputJsonValue;
} | null> {
  const fetchFn = deps?.fetchFn ?? fetch;

  // 1. Primary: ve.dolarapi.com
  try {
    const primaryPayload = await fetchJsonWithTimeout(getBcvPrimaryUrl(deps, baseCurrency), fetchFn);
    const parsed = dolarApiBcvSchema.safeParse(primaryPayload);
    if (parsed.success) {
      return {
        rate: parsed.data.promedio.toFixed(6),
        source: "dolarapi_bcv",
        sourceUpdatedAt: new Date(parsed.data.fechaActualizacion),
        rawPayload: primaryPayload as Prisma.InputJsonValue,
      };
    }
  } catch {
    // Fall through to fallback provider
  }

  // 2. Fallback: datos.cromstudio.com.ve
  try {
    const fallbackPayload = await fetchJsonWithTimeout(getBcvFallbackUrl(deps), fetchFn);
    const parsed = cromStudioBcvSchema.safeParse(fallbackPayload);
    if (parsed.success) {
      const rateVal = baseCurrency === "EUR" ? parsed.data.tasas.EUR : parsed.data.tasas.USD;
      if (rateVal) {
        return {
          rate: rateVal.toFixed(6),
          source: "cromstudio_bcv",
          sourceUpdatedAt: new Date(parsed.data.actualizado_el),
          rawPayload: fallbackPayload as Prisma.InputJsonValue,
        };
      }
    }
  } catch {
    // Both live providers failed
  }

  return null;
}

export async function getOrRefreshBcvRate(
  options: { forceRefresh?: boolean; strictLive?: boolean; baseCurrency?: "USD" | "EUR" } = {},
  deps?: BcvServiceDeps
): Promise<BcvRateResult> {
  const db = deps?.prisma ?? (defaultPrisma as unknown as BcvPrismaLike);
  const now = (deps?.now ?? (() => new Date()))();
  const ttlMs = getBcvTtlMs(deps);
  const baseCurrency = options.baseCurrency ?? "USD";

  const latest = await db.exchangeRate.findFirst({
    where: { baseCurrency, quoteCurrency: "VES" },
    orderBy: { fetchedAt: "desc" },
  });

  if (!options.forceRefresh && latest) {
    const ageMs = now.getTime() - latest.fetchedAt.getTime();
    if (ageMs < ttlMs) {
      return formatRateResult(latest, false, baseCurrency);
    }
  }

  const live = await fetchLiveBcvRate(deps, baseCurrency);
  if (live) {
    const created = await db.exchangeRate.create({
      data: {
        baseCurrency,
        quoteCurrency: "VES",
        rate: live.rate,
        source: live.source,
        sourceUpdatedAt: live.sourceUpdatedAt,
        fetchedAt: now,
        rawPayload: live.rawPayload,
      },
    });
    return formatRateResult(created, false, baseCurrency);
  }

  if (!options.strictLive && latest) {
    return formatRateResult(latest, true, baseCurrency);
  }

  throw new BcvUnavailableError();
}

export async function resolveEffectiveRateForTenant(
  tenant: {
    id: string;
    country: Country;
    currency?: Currency;
    useManualExchangeRate: boolean;
    manualExchangeRate: { toString(): string } | number | string | null;
    updatedAt: Date;
  },
  options: { manualRateFlagEnabled?: boolean; forceRefresh?: boolean } = {},
  deps?: BcvServiceDeps
): Promise<EffectiveRateResult | null> {
  if (tenant.country !== "VE") {
    return null;
  }

  let manualFlagEnabled = options.manualRateFlagEnabled;
  if (manualFlagEnabled === undefined) {
    const db = deps?.prisma ?? (defaultPrisma as unknown as BcvPrismaLike);
    if (db.storeFeatureFlag) {
      const flag = await db.storeFeatureFlag.findUnique({
        where: {
          tenantId_moduleKey: {
            tenantId: tenant.id,
            moduleKey: "MANUAL_EXCHANGE_RATE",
          },
        },
      });
      manualFlagEnabled = Boolean(flag?.enabled);
    } else {
      manualFlagEnabled = true;
    }
  }

  const manualNum =
    tenant.manualExchangeRate != null ? Number(tenant.manualExchangeRate.toString()) : 0;

  const baseCurrency: "USD" | "EUR" = tenant.currency === "EUR" ? "EUR" : "USD";

  if (manualFlagEnabled && tenant.useManualExchangeRate && Number.isFinite(manualNum) && manualNum > 0) {
    const isoUpdated = tenant.updatedAt.toISOString();
    return {
      baseCurrency,
      quoteCurrency: "VES",
      rate: manualNum.toFixed(6),
      rateNumber: manualNum,
      source: "tenant_manual_override",
      sourceUpdatedAt: isoUpdated,
      fetchedAt: isoUpdated,
      isStale: false,
      isManualOverride: true,
    };
  }

  const bcvRate = await getOrRefreshBcvRate(
    { forceRefresh: options.forceRefresh, strictLive: false, baseCurrency },
    deps
  );

  return {
    ...bcvRate,
    isManualOverride: false,
  };
}

export async function freezeOrderCurrencySnapshot(
  tenant: {
    id: string;
    country: Country;
    currency: Currency;
    secondaryCurrency: Currency | null;
    useManualExchangeRate: boolean;
    manualExchangeRate: { toString(): string } | number | string | null;
    updatedAt: Date;
  },
  totalAmount: number | string,
  options: { manualRateFlagEnabled?: boolean } = {},
  deps?: BcvServiceDeps
): Promise<{
  currency: Currency;
  secondaryCurrency: Currency | null;
  exchangeRateSnapshot: string | null;
  exchangeRateSource: OrderExchangeRateSource | null;
  totalSecondaryAmount: string | null;
}> {
  if (tenant.country !== "VE") {
    return {
      currency: tenant.currency,
      secondaryCurrency: null,
      exchangeRateSnapshot: null,
      exchangeRateSource: null,
      totalSecondaryAmount: null,
    };
  }

  const effective = await resolveEffectiveRateForTenant(tenant, options, deps);
  if (!effective) {
    throw new BcvUnavailableError();
  }

  const secondaryNum = convertUsdToVes(totalAmount, effective.rateNumber);
  return {
    currency: tenant.currency,
    secondaryCurrency: tenant.secondaryCurrency ?? "VES",
    exchangeRateSnapshot: effective.rate,
    exchangeRateSource: effective.source,
    totalSecondaryAmount: secondaryNum.toFixed(2),
  };
}
