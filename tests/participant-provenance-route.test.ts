import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/research/outcomes/provenance/route";

const address = (last: string) => `${"1".repeat(31)}${last}`;
const tokenAddress = address("3");
const targetAddress = address("4");
const sourceAddress = address("6");

test("provenance route preserves first-page evidence when a later page is rate-limited", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  const requests: Array<{ wallet: string; cursor: string | null }> = [];
  const cacheDurations: number[] = [];

  process.env.COINGECKO_API_KEY = "provenance-test-secret";
  process.env.COINGECKO_API_BASE_URL =
    "https://pro-api.coingecko.com/api/v3";
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    const walletMatch = url.pathname.match(/\/wallets\/([^/]+)\/transfers$/);
    assert.ok(walletMatch, `Unexpected CoinGecko URL: ${url.pathname}`);
    const wallet = decodeURIComponent(walletMatch[1]);
    const cursor = url.searchParams.get("cursor");
    requests.push({ wallet, cursor });
    cacheDurations.push(
      (init as RequestInit & { next?: { revalidate: number } }).next
        ?.revalidate ?? 0,
    );

    if (wallet === targetAddress && cursor === null) {
      return Response.json({
        data: [
          {
            id: "incoming-1",
            type: "transfer",
            attributes: {
              block_number: 10,
              tx_hash: "ObservedSignature",
              direction: "in",
              token_address: tokenAddress,
              amount_raw: "1250000",
              amount: "1.25",
              block_timestamp: "2026-12-09T10:00:00.000Z",
              from_address: sourceAddress,
              to_address: targetAddress,
              name: "Example",
              symbol: "EXT",
              decimals: 6,
            },
          },
        ],
        meta: { next_cursor: "older-page" },
      });
    }

    if (wallet === targetAddress && cursor === "older-page") {
      return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    if (wallet === sourceAddress && cursor === null) {
      return Response.json({ data: [], meta: { next_cursor: null } });
    }

    throw new Error(`Unexpected wallet-transfer request for ${wallet}`);
  };

  try {
    const response = await POST(
      new Request("http://localhost/api/research/outcomes/provenance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tokenAddress,
          targets: [
            {
              address: targetAddress,
              firstObservedSellAt: "2026-12-09T12:00:00.000Z",
              missingTokenAmount: "2",
            },
          ],
        }),
      }),
    );
    const result = await response.json();

    assert.equal(response.status, 200);
    assert.equal(result.results[0].status, "traced");
    assert.equal(result.results[0].directTransfers.length, 1);
    assert.equal(result.results[0].directPagesRead, 1);
    assert.equal(result.results[0].moreDirectHistoryAvailable, true);
    assert.equal(
      result.results[0].errorMessage,
      "CoinGecko rate-limited this transfer scan.",
    );
    assert.equal(result.coverage.transferPagesRead, 1);
    assert.equal(result.coverage.upstreamAddressesDiscovered, 1);
    assert.deepEqual(requests, [
      { wallet: targetAddress, cursor: null },
      { wallet: targetAddress, cursor: "older-page" },
      { wallet: sourceAddress, cursor: null },
    ]);
    assert.deepEqual(cacheDurations, [60, 60, 60]);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.COINGECKO_API_KEY;
    else process.env.COINGECKO_API_KEY = originalApiKey;
    if (originalBaseUrl === undefined) delete process.env.COINGECKO_API_BASE_URL;
    else process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
  }
});
