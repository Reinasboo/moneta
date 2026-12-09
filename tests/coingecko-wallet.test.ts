import assert from "node:assert/strict";
import test from "node:test";
import { CoinGeckoError } from "../src/lib/coingecko";
import {
  getProviderReportedWalletPnl,
  getWalletBalances,
  getWalletTrades,
  getWalletTransfers,
} from "../src/lib/coingecko-wallet";

const walletAddress = "11111111111111111111111111111111";
const transferPayload = {
  data: [
    {
      id: "solana_1_transfer",
      type: "transfer",
      attributes: {
        block_number: 1,
        tx_hash: "TransactionHash",
        direction: "in",
        token_address: "MintAddress",
        amount_raw: "100000000",
        amount: "0.1",
        block_timestamp: "2026-12-09T10:00:00Z",
        from_address: "SenderAddress",
        to_address: walletAddress,
        name: "Example Token",
        symbol: "EXT",
        decimals: 9,
      },
    },
  ],
  meta: { next_cursor: "opaque-next-cursor" },
};

test("wallet balances preserve precision and normalize nullable provider fields", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  let requestUrl = "";
  let requestKey = "";
  process.env.COINGECKO_API_KEY = "wallet-test-secret";
  process.env.COINGECKO_API_BASE_URL =
    "https://pro-api.coingecko.com/api/v3";
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestKey = new Headers(init?.headers).get("x-cg-pro-api-key") ?? "";
    return Response.json({
      data: {
        id: walletAddress,
        type: "wallet_balance",
        attributes: {
          wallet_address: walletAddress,
          total_value_usd: "12.34567890123456789",
          total_holdings: 1,
          networks: [
            {
              network: "solana",
              value_usd: "12.34567890123456789",
              holdings: 1,
              last_updated_at: "2026-12-09T09:59:00Z",
            },
          ],
          balances: [
            {
              network: "solana",
              address: "MintAddress",
              token_type: "spl",
              name: "Example Token",
              symbol: "EXT",
              decimals: 9,
              coingecko_coin_id: null,
              balance_raw: "100000000",
              balance: "0.1",
              price_usd: "123.4567890123456789",
              value_usd: "12.34567890123456789",
              h24_price_change_percentage: "-12.34",
              total_reserve_in_usd: "500000",
            },
          ],
        },
      },
    });
  };

  try {
    const snapshot = await getWalletBalances(walletAddress, 2, 20);
    assert.equal(snapshot.totalValueUsd, "12.34567890123456789");
    assert.equal(snapshot.balances[0].balance, "0.1");
    assert.equal(snapshot.balances[0].coinGeckoCoinId, null);
    assert.equal(snapshot.balances[0].priceChange24hPercent, -12.34);
    assert.equal(snapshot.hasMore, null);
    assert.equal(requestKey, "wallet-test-secret");
    const url = new URL(requestUrl);
    assert.equal(url.pathname, `/api/v3/onchain/wallets/${walletAddress}/balances`);
    assert.equal(url.searchParams.get("networks"), "solana");
    assert.equal(url.searchParams.get("page"), "2");
    assert.equal(url.searchParams.get("per_page"), "20");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.COINGECKO_API_KEY;
    else process.env.COINGECKO_API_KEY = originalApiKey;
    if (originalBaseUrl === undefined) delete process.env.COINGECKO_API_BASE_URL;
    else process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
  }
});

test("wallet transfers preserve cursors and normalized direction", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  process.env.COINGECKO_API_KEY = "wallet-test-secret";
  process.env.COINGECKO_API_BASE_URL =
    "https://pro-api.coingecko.com/api/v3";
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestInit = init;
    return Response.json(transferPayload);
  };

  try {
    const result = await getWalletTransfers(
      walletAddress,
      "opaque-current-cursor",
      10,
      60,
    );
    assert.equal(result.data[0].direction, "in");
    assert.equal(result.data[0].amount, "0.1");
    assert.equal(result.nextCursor, "opaque-next-cursor");
    const url = new URL(requestUrl);
    assert.match(url.pathname, /\/onchain\/networks\/solana\/wallets\//);
    assert.equal(url.searchParams.get("cursor"), "opaque-current-cursor");
    assert.equal(url.searchParams.get("per_page"), "10");
    assert.deepEqual(
      (requestInit as RequestInit & { next?: { revalidate: number } }).next,
      { revalidate: 60 },
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.COINGECKO_API_KEY;
    else process.env.COINGECKO_API_KEY = originalApiKey;
    if (originalBaseUrl === undefined) delete process.env.COINGECKO_API_BASE_URL;
    else process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
  }
});

test("wallet trades normalize transaction and token fields", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  process.env.COINGECKO_API_KEY = "wallet-test-secret";
  process.env.COINGECKO_API_BASE_URL =
    "https://pro-api.coingecko.com/api/v3";
  globalThis.fetch = async () =>
    Response.json({
      data: [
        {
          id: "solana_trade_1",
          type: "trade",
          attributes: {
            pool_address: "PoolAddress",
            pool_dex: "example-dex",
            block_number: 10,
            block_timestamp: "2026-12-09T10:00:00Z",
            tx_hash: "TradeHash",
            tx_from_address: walletAddress,
            kind: "buy",
            from_token_address: "NativeMint",
            from_token_amount: "1.25",
            to_token_address: "TokenMint",
            to_token_amount: "5",
            price_from_in_usd: "2.5",
            price_to_in_usd: "0.5",
            volume_in_usd: "2.5",
            is_anomalous: false,
          },
        },
      ],
      meta: { next_cursor: null },
    });

  try {
    const result = await getWalletTrades(walletAddress, null, 10);
    assert.equal(result.data[0].kind, "buy");
    assert.equal(result.data[0].fromTokenAmount, "1.25");
    assert.equal(result.data[0].volumeUsd, "2.5");
    assert.equal(result.nextCursor, null);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.COINGECKO_API_KEY;
    else process.env.COINGECKO_API_KEY = originalApiKey;
    if (originalBaseUrl === undefined) delete process.env.COINGECKO_API_BASE_URL;
    else process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
  }
});

test("provider wallet PnL is explicitly identified as provider reported", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  process.env.COINGECKO_API_KEY = "wallet-test-secret";
  process.env.COINGECKO_API_BASE_URL =
    "https://pro-api.coingecko.com/api/v3";
  globalThis.fetch = async () =>
    Response.json({
      data: {
        id: walletAddress,
        type: "wallet_pnl",
        attributes: {
          wallet_address: walletAddress,
          total_realized_pnl_usd: "0",
          total_unrealized_pnl_usd: null,
          total_tokens: 1,
          networks: [
            {
              network: "solana",
              realized_pnl_usd: "1.25",
              unrealized_pnl_usd: null,
              tokens: 1,
            },
          ],
          token_stats: [
            {
              network: "solana",
              address: "TokenMint",
              name: "Example Token",
              symbol: "EXT",
              decimals: 9,
              realized_pnl_usd: "1.25",
              unrealized_pnl_usd: null,
              average_buy_price_usd: "0.25",
              average_sell_price_usd: "0.5",
              total_buy_count: 2,
              total_sell_count: 1,
              total_buy_token_amount: "10",
              total_sell_token_amount: "5",
              total_buy_usd: "2.5",
              total_sell_usd: "2.5",
            },
          ],
        },
      },
    });

  try {
    const result = await getProviderReportedWalletPnl(walletAddress);
    assert.equal(result.methodology, "provider_reported");
    assert.equal(result.totalRealizedPnlUsd, "0");
    assert.equal(result.totalUnrealizedPnlUsd, null);
    assert.equal(result.tokenStats[0].averageBuyPriceUsd, "0.25");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.COINGECKO_API_KEY;
    else process.env.COINGECKO_API_KEY = originalApiKey;
    if (originalBaseUrl === undefined) delete process.env.COINGECKO_API_BASE_URL;
    else process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
  }
});

test("invalid addresses are rejected before contacting CoinGecko", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    return Response.json({});
  };

  try {
    await assert.rejects(getWalletBalances("not-a-wallet"), /valid Solana wallet/);
    assert.equal(fetchCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("malformed wallet payloads fail visibly", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.COINGECKO_API_KEY;
  const originalBaseUrl = process.env.COINGECKO_API_BASE_URL;
  process.env.COINGECKO_API_KEY = "wallet-test-secret";
  process.env.COINGECKO_API_BASE_URL =
    "https://pro-api.coingecko.com/api/v3";
  globalThis.fetch = async () => Response.json({ data: [] });

  try {
    await assert.rejects(
      getWalletBalances(walletAddress),
      (error: unknown) =>
        error instanceof CoinGeckoError && error.status === 502,
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.COINGECKO_API_KEY;
    else process.env.COINGECKO_API_KEY = originalApiKey;
    if (originalBaseUrl === undefined) delete process.env.COINGECKO_API_BASE_URL;
    else process.env.COINGECKO_API_BASE_URL = originalBaseUrl;
  }
});
