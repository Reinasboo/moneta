import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  FxProviderError,
  fxRateForDate,
  getHistoricalFxRates,
  getLatestFxRate,
  getSupportedFxCurrencies,
} from "../src/lib/fx";
import { multiplyDecimalStrings } from "../src/lib/financial-intelligence";
import {
  convertCurrencyAmount,
  formatCurrencyAmount,
} from "../src/lib/currency-format";

const originalFetch = globalThis.fetch;

test("currency picker catalog includes only fiat currencies with valid USD quotes", async () => {
  globalThis.fetch = async input => Response.json(String(input).includes('/currencies') ? [
    { iso_code: 'NGN', name: 'Nigerian Naira', type: 'currency' },
    { iso_code: 'EUR', name: 'Euro', type: 'currency' },
    { iso_code: 'BTC', name: 'Bitcoin', type: 'crypto' },
    { iso_code: 'ZZZ', name: 'No quote', type: 'currency' },
  ] : [
    { date: '2026-12-08', base: 'USD', quote: 'NGN', rate: 1500 },
    { date: '2026-12-08', base: 'USD', quote: 'EUR', rate: 0.9 },
    { date: '2026-12-08', base: 'USD', quote: 'BTC', rate: 0.00001 },
  ]);
  assert.deepEqual((await getSupportedFxCurrencies()).map(row => row.code), ['EUR', 'NGN', 'USD']);
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("latest FX rates validate and normalize identity currency", async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        date: "2026-03-16",
        base: "USD",
        quote: "EUR",
        rate: 0.92,
      }),
      { status: 200 },
    );

  assert.deepEqual(await getLatestFxRate("usd", "eur"), {
    date: "2026-03-16",
    base: "USD",
    quote: "EUR",
    rate: "0.92",
  });
  assert.equal((await getLatestFxRate("USD", "USD")).rate, "1");
});

test("historical FX rates validate records and use the latest prior date", async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify([
        { date: "2026-03-13", base: "USD", quote: "EUR", rate: 0.91 },
        { date: "2026-03-16", base: "USD", quote: "EUR", rate: 0.92 },
      ]),
      { status: 200 },
    );

  const rates = await getHistoricalFxRates(
    "USD",
    "EUR",
    "2026-03-13",
    "2026-03-16",
  );
  assert.equal(fxRateForDate("2026-03-14", rates)?.rate, "0.91");
  assert.equal(fxRateForDate("2026-03-12", rates), null);
});

test("FX requests reject invalid dates, provider rates, and unsupported currencies", async () => {
  await assert.rejects(
    getHistoricalFxRates("USD", "EUR", "2026-02-30", "2026-03-01"),
    (error: unknown) =>
      error instanceof FxProviderError && error.status === 400,
  );

  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ date: "2026-03-16", base: "USD", quote: "EUR", rate: 0 }),
      { status: 200 },
    );
  await assert.rejects(
    getLatestFxRate("USD", "EUR"),
    (error: unknown) =>
      error instanceof FxProviderError && error.status === 502,
  );

  globalThis.fetch = async () => new Response("Not found", { status: 404 });
  await assert.rejects(
    getLatestFxRate("USD", "ZZZ"),
    (error: unknown) =>
      error instanceof FxProviderError && error.status === 422,
  );
});

test("decimal FX multiplication preserves precision and formatting", () => {
  assert.equal(multiplyDecimalStrings("123456789.12345678", "1.25"), "154320986.404320975");
  assert.equal(multiplyDecimalStrings("1e-8", "2.5"), "0.000000025");
  assert.equal(convertCurrencyAmount("12.34", "0.92"), "11.3528");
  assert.equal(convertCurrencyAmount(null, "0.92"), null);
  assert.equal(formatCurrencyAmount(11.3528, "EUR"), "€11.35");
  assert.equal(formatCurrencyAmount("", "EUR"), "Unavailable");
});
