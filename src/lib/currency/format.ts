import { Currency, Prisma } from "@prisma/client";

function toDecimal(value: number | string): Prisma.Decimal {
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new RangeError(`Invalid monetary amount: ${String(value)}`);
  }
  if (typeof value === "string" && value.trim() === "") {
    throw new RangeError(`Invalid monetary amount: ${String(value)}`);
  }

  try {
    const decimal = new Prisma.Decimal(value);
    if (!decimal.isFinite()) {
      throw new RangeError(`Invalid monetary amount: ${String(value)}`);
    }
    return decimal;
  } catch (err) {
    if (err instanceof RangeError) {
      throw err;
    }
    throw new RangeError(`Invalid monetary amount: ${String(value)}`);
  }
}

export function roundCurrency(value: number | string, decimals = 2): number {
  return toDecimal(value)
    .toDecimalPlaces(decimals, Prisma.Decimal.ROUND_HALF_UP)
    .toNumber();
}

export function convertUsdToVes(amountUsd: number | string, rate: number | string): number {
  const usd = toDecimal(amountUsd);
  const bcvRate = toDecimal(rate);
  return usd
    .mul(bcvRate)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
    .toNumber();
}

export function formatCurrency(amount: number | string, currency: Currency): string {
  const num = roundCurrency(amount, 2);

  if (currency === "MXN") {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  if (currency === "EUR") {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  // VES -> "Bs. 22.320,08"
  const formattedVes = new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);

  return `Bs. ${formattedVes}`;
}

export function formatOrderAmounts(params: {
  amount: number | string;
  currency: Currency;
  secondaryCurrency?: Currency | null;
  exchangeRateSnapshot?: number | string | null;
}): {
  primaryFormatted: string;
  secondaryAmount: string | null;
  secondaryFormatted: string | null;
} {
  const primaryFormatted = formatCurrency(params.amount, params.currency);

  if (
    (params.currency === "USD" || params.currency === "EUR") &&
    params.secondaryCurrency === "VES" &&
    params.exchangeRateSnapshot != null
  ) {
    const vesNumeric = convertUsdToVes(params.amount, params.exchangeRateSnapshot);
    const secondaryAmount = vesNumeric.toFixed(2);
    return {
      primaryFormatted,
      secondaryAmount,
      secondaryFormatted: formatCurrency(vesNumeric, "VES"),
    };
  }

  return {
    primaryFormatted,
    secondaryAmount: null,
    secondaryFormatted: null,
  };
}
