import { multiplyDecimalStrings } from "@/lib/financial-intelligence";

export function convertCurrencyAmount(
  amount: number | string | null,
  rate: string | null,
): string | null {
  if (amount === null || rate === null) return null;
  const decimalAmount = typeof amount === "number"
    ? Number.isFinite(amount) ? String(amount) : null
    : amount;
  if (decimalAmount === null) return null;
  return multiplyDecimalStrings(decimalAmount, rate);
}

export function formatCurrencyAmount(
  amount: number | string,
  currency: string,
  options: {
    maximumFractionDigits?: number;
    maximumSignificantDigits?: number;
    notation?: "standard" | "compact";
  } = {},
): string {
  const normalizedCurrency = currency.trim().toUpperCase();
  if (
    typeof amount === "string" &&
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(amount.trim())
  ) {
    return "Unavailable";
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) {
    return "Unavailable";
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: normalizedCurrency,
      maximumFractionDigits: options.maximumFractionDigits ?? 2,
      ...(options.maximumSignificantDigits !== undefined
        ? { maximumSignificantDigits: options.maximumSignificantDigits }
        : {}),
      ...(options.notation ? { notation: options.notation } : {}),
    }).format(numericAmount);
  } catch (error) {
    if (error instanceof RangeError) {
      return `${numericAmount.toLocaleString("en-US")} ${normalizedCurrency}`;
    }
    throw error;
  }
}
