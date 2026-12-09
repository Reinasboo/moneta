export type FxRate = {
  date: string;
  base: string;
  quote: string;
  rate: string;
};

export class FxProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "FxProviderError";
  }
}

const apiBaseUrl = "https://api.frankfurter.dev/v2";
const currencyCodePattern = /^[A-Z]{3}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const maximumHistoryDays = 373;

function isValidDate(value: string) {
  if (!datePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value;
}

function validateCurrency(value: string) {
  const currency = value.trim().toUpperCase();
  if (!currencyCodePattern.test(currency)) {
    throw new FxProviderError("Currency codes must contain three letters.", 400);
  }
  return currency;
}

function parseRate(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return String(value);
}

function parseRateRecord(
  value: unknown,
  base: string,
  quote: string,
): FxRate | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const rate = parseRate(record.rate);
  if (
    typeof record.date !== "string" ||
    !isValidDate(record.date) ||
    record.base !== base ||
    record.quote !== quote ||
    rate === null
  ) {
    return null;
  }
  return { date: record.date, base, quote, rate };
}

async function fetchProviderJson(url: URL, revalidate: number): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(12000) });
  } catch {
    throw new FxProviderError("Exchange rates are temporarily unavailable.", 502);
  }

  if (response.status === 404 || response.status === 422) {
    throw new FxProviderError(
      "No exchange rate is available for that currency or date.",
      422,
    );
  }
  if (!response.ok) {
    throw new FxProviderError("Exchange rates are temporarily unavailable.", 502);
  }

  try {
    return await response.json();
  } catch {
    throw new FxProviderError(
      "The exchange-rate provider returned an invalid response.",
      502,
    );
  }
}

export async function getSupportedFxCurrencies(): Promise<Array<{ code: string; name: string }>> {
  const [catalog, quotes] = await Promise.all([
    fetchProviderJson(new URL(`${apiBaseUrl}/currencies`), 86400),
    fetchProviderJson(new URL(`${apiBaseUrl}/rates?base=USD`), 1800),
  ]);
  if (!Array.isArray(catalog) || !Array.isArray(quotes)) {
    throw new FxProviderError("Currencies are temporarily unavailable.", 502);
  }
  const supported = new Set(["USD"]);
  for (const row of quotes) {
    if (row && typeof row.quote === "string" && parseRateRecord(row, "USD", row.quote)) supported.add(row.quote);
  }
  const currencies = new Map<string, { code: string; name: string }>([["USD", { code: "USD", name: "United States Dollar" }]]);
  for (const row of catalog) {
    if (row && row.type === "currency" && typeof row.iso_code === "string" && currencyCodePattern.test(row.iso_code) && typeof row.name === "string" && supported.has(row.iso_code)) {
      currencies.set(row.iso_code, { code: row.iso_code, name: row.name });
    }
  }
  return [...currencies.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getLatestFxRate(
  baseInput: string,
  quoteInput: string,
): Promise<FxRate> {
  const base = validateCurrency(baseInput);
  const quote = validateCurrency(quoteInput);
  if (base === quote) {
    return {
      date: new Date().toISOString().slice(0, 10),
      base,
      quote,
      rate: "1",
    };
  }

  const url = new URL(`${apiBaseUrl}/rate/${base}/${quote}`);
  const payload = await fetchProviderJson(url, 1800);
  const rate = parseRateRecord(payload, base, quote);
  if (!rate) {
    throw new FxProviderError(
      "The exchange-rate provider returned an unexpected response.",
      502,
    );
  }
  return rate;
}

export async function getHistoricalFxRates(
  baseInput: string,
  quoteInput: string,
  from: string,
  to: string,
): Promise<FxRate[]> {
  const base = validateCurrency(baseInput);
  const quote = validateCurrency(quoteInput);
  if (!isValidDate(from) || !isValidDate(to) || from > to) {
    throw new FxProviderError("The historical FX date range is invalid.", 400);
  }
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
    86_400_000;
  if (days > maximumHistoryDays) {
    throw new FxProviderError(
      `Historical exchange rates are limited to ${maximumHistoryDays} days per request.`,
      400,
    );
  }
  if (base === quote) return [{ date: from, base, quote, rate: "1" }];

  const url = new URL(`${apiBaseUrl}/rates`);
  url.searchParams.set("from", from);
  url.searchParams.set("to", to);
  url.searchParams.set("base", base);
  url.searchParams.set("quotes", quote);
  const payload = await fetchProviderJson(url, 21_600);
  if (!Array.isArray(payload)) {
    throw new FxProviderError(
      "The exchange-rate provider returned an unexpected response.",
      502,
    );
  }

  const rates: FxRate[] = [];
  for (const entry of payload) {
    const rate = parseRateRecord(entry, base, quote);
    if (!rate) {
      throw new FxProviderError(
        "The exchange-rate provider returned an unexpected response.",
        502,
      );
    }
    rates.push(rate);
  }
  if (rates.length === 0) {
    throw new FxProviderError(
      "No historical exchange rates are available for that currency and date range.",
      422,
    );
  }
  return rates.sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}

export function fxRateForDate(
  date: string,
  rates: readonly FxRate[],
): FxRate | null {
  let match: FxRate | null = null;
  for (const rate of rates) {
    if (rate.date > date) break;
    match = rate;
  }
  return match;
}
