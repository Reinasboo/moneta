import assert from "node:assert/strict";
import test from "node:test";
import { CoinGeckoError, getMarketCategories } from "../src/lib/coingecko";

test("market categories are normalized and provider auth stays server-side", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  let requestUrl = "";
  let requestUserAgent = "";
  const providerCategories = Array.from({ length: 25 }, (_, index) => ({
    id: `category-${index}`,
    name: `Category ${index}`,
    market_cap: 1000 - index,
    volume_24h: 50 + index,
    market_cap_change_24h: 2.5,
  }));

  process.env.COINGECKO_API_KEY = "unit-test-secret";
  process.env.COINGECKO_API_BASE_URL = "https://api.coingecko.com/api/v3";
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestUserAgent = new Headers(init?.headers).get("user-agent") ?? "";
    return Response.json(providerCategories);
  };

  try {
    const categories = await getMarketCategories();
    assert.equal(categories.length, 20);
    assert.deepEqual(categories[0], {
      id: "category-0",
      name: "Category 0",
      marketCapUsd: 1000,
      volume24hUsd: 50,
      marketCapChange24hPercent: 2.5,
    });
    assert.equal(categories[19].id, "category-19");
    assert.match(requestUrl, /coins\/categories\?/);
    assert.match(requestUrl, /per_page=20/);
    assert.match(requestUserAgent, /^Moneta\//);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.COINGECKO_API_KEY;
    } else {
      process.env.COINGECKO_API_KEY = originalApiKey;
    }
    if (originalBaseUrl === undefined) {
      delete process.env.COINGECKO_API_BASE_URL;
    } else {
      process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
    }
  }
});

test("provider error details redact the configured API key", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  process.env.COINGECKO_API_KEY = "unit-test-secret";
  process.env.COINGECKO_API_BASE_URL = "https://api.coingecko.com/api/v3";
  globalThis.fetch = async () =>
    Response.json(
      { error: "Invalid key: unit-test-secret" },
      { status: 400 },
    );

  try {
    await assert.rejects(getMarketCategories(), (error: unknown) => {
      assert.ok(error instanceof CoinGeckoError);
      assert.equal(error.status, 400);
      assert.equal(error.providerMessage, "Invalid key: [redacted]");
      assert.equal(error.providerMessage?.includes("unit-test-secret"), false);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.COINGECKO_API_KEY;
    } else {
      process.env.COINGECKO_API_KEY = originalApiKey;
    }
    if (originalBaseUrl === undefined) {
      delete process.env.COINGECKO_API_BASE_URL;
    } else {
      process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
    }
  }
});

test("the API key is not sent to an unapproved provider host", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  let fetchCalled = false;
  process.env.COINGECKO_API_KEY = "unit-test-secret";
  process.env.COINGECKO_API_BASE_URL =
    "https://api.coingecko.com.attacker.invalid/api/v3";
  globalThis.fetch = async () => {
    fetchCalled = true;
    return Response.json([]);
  };

  try {
    await assert.rejects(
      getMarketCategories(),
      /official CoinGecko API v3 origin/,
    );
    assert.equal(fetchCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.COINGECKO_API_KEY;
    } else {
      process.env.COINGECKO_API_KEY = originalApiKey;
    }
    if (originalBaseUrl === undefined) {
      delete process.env.COINGECKO_API_BASE_URL;
    } else {
      process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
    }
  }
});
