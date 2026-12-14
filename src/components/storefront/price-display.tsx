import { Currency } from "@prisma/client";
import { convertUsdToVes, formatCurrency } from "@/lib/currency/format";

export function PriceDisplay({
  amount,
  currency,
  secondaryCurrency,
  exchangeRate,
  className = "",
  secondaryClassName = "text-xs text-slate-500",
}: {
  amount: string | number;
  currency: Currency;
  secondaryCurrency?: Currency | null;
  exchangeRate?: number | string | null;
  className?: string;
  secondaryClassName?: string;
}) {
  const primary = formatCurrency(amount, currency);
  const showSecondary =
    (currency === "USD" || currency === "EUR") &&
    secondaryCurrency === "VES" &&
    exchangeRate != null;

  return (
    <div className={className}>
      <span className="font-bold">{primary}</span>
      {showSecondary && (
        <div className={secondaryClassName}>
          {formatCurrency(convertUsdToVes(amount, exchangeRate), "VES")}
        </div>
      )}
    </div>
  );
}
