import { CoinGeckoError, requestCoinGeckoJson } from "@/lib/coingecko";

export type CoinGeckoCapabilityStatus =
  "integrated" | "provider-gated" | "not-tested";
export type CoinGeckoCapability = {
  id: string;
  family: string;
  label: string;
  endpoint: string;
  personal: boolean;
  business: boolean;
  status: CoinGeckoCapabilityStatus;
  refreshSeconds: number;
  note: string;
  defaults: Record<string, string>;
};
type Definition = [string, string, string, string, Record<string, string>?];
const definitions: Definition[] = [
  ["coin-search", "Coins", "Find assets", "/search", {}],
  ["coin-list", "Coins", "Asset directory", "/coins/list"],
  [
    "coin-markets",
    "Coins",
    "Market overview",
    "/coins/markets",
    { vs_currency: "usd", per_page: "50", page: "1", sparkline: "false" },
  ],
  [
    "coin-details",
    "Coins",
    "Asset profile",
    "/coins/{assetId}",
    {
      localization: "false",
      tickers: "false",
      community_data: "false",
      developer_data: "false",
    },
  ],
  ["coin-tickers", "Coins", "Asset markets", "/coins/{assetId}/tickers"],
  [
    "coin-history",
    "Coins",
    "Price history",
    "/coins/{assetId}/market_chart",
    { vs_currency: "usd", days: "7" },
  ],
  [
    "coin-ohlc",
    "Coins",
    "Price candles",
    "/coins/{assetId}/ohlc",
    { vs_currency: "usd", days: "7" },
  ],
  [
    "coin-historical-date",
    "Coins",
    "Value on a date",
    "/coins/{assetId}/history",
  ],
  ["new-coins", "Discovery", "Recently listed assets", "/coins/list/new"],
  [
    "gainers-losers",
    "Discovery",
    "Biggest movers",
    "/coins/top_gainers_losers",
    { vs_currency: "usd", duration: "24h" },
  ],
  ["trending", "Discovery", "Trending assets", "/search/trending"],
  [
    "coin-screen",
    "Discovery",
    "Screen assets",
    "/coins/megafilter",
    { vs_currency: "usd" },
  ],
  ["global-market", "Market", "Global markets", "/global"],
  [
    "global-defi",
    "Market",
    "DeFi market",
    "/global/decentralized_finance_defi",
  ],
  [
    "global-history",
    "Market",
    "Global market history",
    "/global/market_cap_chart",
    { vs_currency: "usd", days: "30" },
  ],
  ["categories", "Market", "Market sectors", "/coins/categories"],
  ["category-list", "Market", "Sector directory", "/coins/categories/list"],
  [
    "exchanges",
    "Exchanges",
    "Spot exchanges",
    "/exchanges",
    { per_page: "50", page: "1" },
  ],
  [
    "exchange-details",
    "Exchanges",
    "Exchange profile",
    "/exchanges/{exchangeId}",
  ],
  [
    "exchange-tickers",
    "Exchanges",
    "Exchange markets",
    "/exchanges/{exchangeId}/tickers",
  ],
  [
    "exchange-history",
    "Exchanges",
    "Exchange volume",
    "/exchanges/{exchangeId}/volume_chart",
    { days: "7" },
  ],
  ["derivatives", "Derivatives", "Derivatives markets", "/derivatives"],
  [
    "derivative-exchanges",
    "Derivatives",
    "Derivatives exchanges",
    "/derivatives/exchanges",
  ],
  [
    "derivative-details",
    "Derivatives",
    "Derivatives exchange profile",
    "/derivatives/exchanges/{exchangeId}",
  ],
  [
    "derivative-underlyings",
    "Derivatives",
    "Underlying assets",
    "/derivatives/underlyings",
  ],
  ["networks", "Onchain", "Supported networks", "/onchain/networks"],
  [
    "dexes",
    "Onchain",
    "Decentralized exchanges",
    "/onchain/networks/{network}/dexes",
  ],
  ["pool-search", "Onchain", "Find liquidity pools", "/onchain/search/pools"],
  [
    "onchain-pools",
    "Onchain",
    "Top liquidity pools",
    "/onchain/networks/{network}/pools",
  ],
  [
    "pool-details",
    "Onchain",
    "Pool overview",
    "/onchain/networks/{network}/pools/{address}",
  ],
  [
    "pool-info",
    "Onchain",
    "Pool token information",
    "/onchain/networks/{network}/pools/{address}/info",
  ],
  [
    "pool-ohlcv",
    "Onchain",
    "Pool price and volume",
    "/onchain/networks/{network}/pools/{address}/ohlcv/{timeframe}",
    { aggregate: "1", limit: "100", currency: "usd" },
  ],
  [
    "pool-trades",
    "Onchain",
    "Recent pool trades",
    "/onchain/networks/{network}/pools/{address}/trades",
  ],
  [
    "pool-liquidity",
    "Onchain",
    "Liquidity deposits and withdrawals",
    "/onchain/networks/{network}/pools/{address}/liquidity_events",
  ],
  [
    "new-pools",
    "Discovery",
    "New Solana pools",
    "/onchain/networks/{network}/new_pools",
  ],
  [
    "trending-pools",
    "Discovery",
    "Trending pools",
    "/onchain/networks/{network}/trending_pools",
  ],
  [
    "pool-screen",
    "Discovery",
    "Screen liquidity pools",
    "/onchain/pools/megafilter",
  ],
  [
    "onchain-tokens",
    "Tokens",
    "Token overview",
    "/onchain/networks/{network}/tokens/{address}",
  ],
  [
    "security",
    "Tokens",
    "Token information and indicators",
    "/onchain/networks/{network}/tokens/{address}/info",
  ],
  [
    "token-pools",
    "Tokens",
    "Token liquidity pools",
    "/onchain/networks/{network}/tokens/{address}/pools",
  ],
  [
    "token-prices",
    "Tokens",
    "Token price",
    "/onchain/simple/networks/{network}/token_price/{address}",
  ],
  [
    "token-trades",
    "Tokens",
    "Token trading activity",
    "/onchain/networks/{network}/tokens/{address}/trades",
  ],
  [
    "token-ohlcv",
    "Tokens",
    "Token price candles",
    "/onchain/networks/{network}/tokens/{address}/ohlcv/{timeframe}",
    { aggregate: "1", limit: "100" },
  ],
  [
    "holders",
    "Tokens",
    "Largest holders",
    "/onchain/networks/{network}/tokens/{address}/top_holders",
  ],
  [
    "holder-history",
    "Tokens",
    "Holder trends",
    "/onchain/networks/{network}/tokens/{address}/holders_chart",
  ],
  [
    "top-traders",
    "Tokens",
    "Top traders",
    "/onchain/networks/{network}/tokens/{address}/top_traders",
  ],
  ["onchain-categories", "Onchain", "Onchain sectors", "/onchain/categories"],
  [
    "category-pools",
    "Onchain",
    "Sector pools",
    "/onchain/categories/{categoryId}/pools",
  ],
  [
    "rwa",
    "Real-world assets",
    "Real-world asset markets",
    "/rwas/markets",
    { vs_currency: "usd" },
  ],
  ["rwa-list", "Real-world assets", "Real-world asset directory", "/rwas/list"],
  [
    "rwa-details",
    "Real-world assets",
    "Real-world asset profile",
    "/rwas/{assetId}",
  ],
  [
    "rwa-tickers",
    "Real-world assets",
    "Real-world asset markets and venues",
    "/rwas/{assetId}/tickers",
  ],
  [
    "rwa-history",
    "Real-world assets",
    "Real-world asset history",
    "/rwas/{assetId}/market_chart",
    { vs_currency: "usd", days: "30" },
  ],
  ["rwa-issuers", "Real-world assets", "Asset issuers", "/rwas/issuers/list"],
  ["nft", "NFTs", "Collection markets", "/nfts/markets", { per_page: "50" }],
  ["nft-list", "NFTs", "Collection directory", "/nfts/list"],
  ["nft-details", "NFTs", "Collection profile", "/nfts/{assetId}"],
  [
    "nft-history",
    "NFTs",
    "Collection price history",
    "/nfts/{assetId}/market_chart",
    { days: "30" },
  ],
  ["nft-tickers", "NFTs", "Collection marketplaces", "/nfts/{assetId}/tickers"],
  [
    "public-treasuries",
    "Treasuries",
    "Public Bitcoin treasuries",
    "/companies/public_treasury/{assetId}",
  ],
  [
    "government-treasuries",
    "Treasuries",
    "Government holdings",
    "/governments/public_treasury/{assetId}",
  ],
  ["treasury-entities", "Treasuries", "Treasury directory", "/entities/list"],
  [
    "treasury-details",
    "Treasuries",
    "Entity holdings",
    "/public_treasury/{entityId}",
  ],
  [
    "treasury-history",
    "Treasuries",
    "Entity holdings history",
    "/public_treasury/{entityId}/{assetId}/holding_chart",
    { days: "30" },
  ],
  [
    "treasury-transactions",
    "Treasuries",
    "Entity transactions",
    "/public_treasury/{entityId}/transaction_history",
  ],
];

export const coingeckoCapabilities: readonly CoinGeckoCapability[] =
  definitions.map(([id, family, label, endpoint, defaults]) => ({
    id,
    family,
    label,
    endpoint,
    defaults: defaults ?? {},
    personal: true,
    business: true,
    status: "not-tested",
    refreshSeconds: family === "Onchain" || family === "Tokens" ? 60 : 300,
    note: label,
  }));
export function capability(id: string) {
  return coingeckoCapabilities.find((item) => item.id === id) ?? null;
}
export function capabilitiesFor(mode: "personal" | "business") {
  return coingeckoCapabilities.filter((item) => item[mode]);
}
export type CapabilityInput = {
  network?: string;
  address?: string;
  assetId?: string;
  exchangeId?: string;
  entityId?: string;
  categoryId?: string;
  timeframe?: string;
  query?: string;
  page?: number;
  perPage?: number;
  cursor?: string;
  days?: string;
  date?: string;
  category?: string;
  probe?: boolean;
};

export function platformRequest(id: string, input: CapabilityInput = {}) {
  const item = capability(id);
  if (!item) throw new Error("Unknown CoinGecko capability.");
  const values: Record<string, string | undefined> = {
    network: input.network ?? "solana",
    timeframe: input.timeframe ?? "day",
    address: input.address,
    assetId: input.assetId,
    exchangeId: input.exchangeId,
    entityId: input.entityId,
    categoryId: input.categoryId,
  };
  let endpoint = item.endpoint.replace(/\{(\w+)\}/g, (_, field: string) => {
    const value = values[field]?.trim();
    if (!value || !/^[a-zA-Z0-9_-]{1,200}$/.test(value))
      throw new Error(`${field} is required and must be a valid identifier.`);
    return value;
  });
  if (input.timeframe && !["minute", "hour", "day"].includes(input.timeframe))
    throw new Error("Invalid chart interval.");
  const query: Record<string, string> = { ...item.defaults };
  if (["coin-search", "pool-search"].includes(id)) {
    if (!input.query?.trim() || input.query.length > 100)
      throw new Error("A search query of up to 100 characters is required.");
    query.query = input.query.trim();
  }
  for (const [name, value, max] of [
    ["page", input.page, 1000],
    ["per_page", input.perPage, id === "token-trades" ? 300 : 100],
  ] as const) {
    if (value !== undefined) {
      if (!Number.isSafeInteger(value) || value < 1 || value > max)
        throw new Error(`Invalid ${name}.`);
      query[name] = String(value);
    }
    if (input.cursor !== undefined) {
      if (
        id !== "token-trades" ||
        typeof input.cursor !== "string" ||
        input.cursor.length === 0 ||
        input.cursor.length > 2048 ||
        /[\u0000-\u001f\u007f]/.test(input.cursor)
      )
        throw new Error("Invalid token-trade cursor.");
      query.cursor = input.cursor;
    }
  }
  if (input.days) {
    if (!/^(1|7|14|30|90|180|365)$/.test(input.days))
      throw new Error("Invalid history period.");
    query.days = input.days;
  }
  if (id === "coin-historical-date") {
    if (!input.date || !/^\d{2}-\d{2}-\d{4}$/.test(input.date))
      throw new Error("A date in DD-MM-YYYY format is required.");
    query.date = input.date;
  }
  if (input.category) {
    if (!/^[a-z0-9-]{1,100}$/.test(input.category))
      throw new Error("Invalid category.");
    query.category = input.category;
  }
  return { endpoint, query, refreshSeconds: item.refreshSeconds };
}

export async function getPlatformCapability(
  id: string,
  input: CapabilityInput = {},
) {
  const request = platformRequest(id, input);
  const payload = await requestCoinGeckoJson(
    request.endpoint,
    request.query,
    request.refreshSeconds,
  );
  if (payload === null || typeof payload !== "object")
    throw new CoinGeckoError(
      "Market research returned an unexpected response.",
      502,
    );
  return payload;
}

export type ResearchRow = {
  id: string;
  name: string;
  image?: string;
  values: Record<string, string | number | null>;
};
export function normalizeResearch(payload: unknown): ResearchRow[] {
  const record = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const root = record(payload);
  const data = root.data ?? payload;
  const nested = record(data);
  const attrs = record(nested.attributes);
  const candidates = Array.isArray(data)
    ? data
    : ([
        root.tickers,
        root.companies,
        root.governments,
        root.coins,
        root.nfts,
        root.transactions,
        nested.tickers,
        attrs.top_holders,
        attrs.holders,
        attrs.top_traders,
        attrs.ohlcv_list,
        ...Object.values(attrs),
        ...Object.values(nested),
      ].find((value) => Array.isArray(value) && value.length > 0) ?? [data]);
  return (candidates as unknown[]).slice(0, 100).map((entry, index) => {
    if (Array.isArray(entry)) {
      const time = Number(entry[0]) * (Number(entry[0]) < 1e12 ? 1000 : 1);
      return {
        id: String(index),
        name: Number.isFinite(time)
          ? new Date(time).toISOString()
          : String(entry[0]),
        values: Object.fromEntries(
          entry
            .slice(1)
            .map((v, i) => [
              entry.length === 2
                ? "Value"
                : (["Open", "High", "Low", "Close", "Volume"][i] ??
                  `Value ${i + 1}`),
              typeof v === "number" ? v : String(v),
            ]),
        ),
      };
    }
    let row = record(entry);
    if (row.item) row = record(row.item);
    const attrs = { ...row, ...record(row.attributes) };
    const values: ResearchRow["values"] = {};
    const image = [
      "thumb",
      "small",
      "image",
      "image_url",
      "thumbnail",
      "thumbnail_url",
      "large",
    ]
      .map((key) => attrs[key])
      .find((value): value is string => {
        if (typeof value !== "string") return false;
        try {
          return new URL(value).protocol === "https:";
        } catch {
          return false;
        }
      });
    function scalarFields(
      source: Record<string, unknown>,
      prefix = "",
      depth = 0,
    ) {
      for (const [key, value] of Object.entries(source)) {
        if (
          /image|url|description|links|tickers|attributes|relationships|contract_address|^thumb(?:nail)?$|^small$|^large$|^id$|^name$|^type$/.test(
            key,
          )
        )
          continue;
        const label = `${prefix}${key}`.replaceAll("_", " ");
        if (
          value === null ||
          typeof value === "number" ||
          typeof value === "boolean" ||
          (typeof value === "string" && value.length < 100)
        )
          values[label] =
            typeof value === "boolean" ? (value ? "Yes" : "No") : value;
        else if (
          depth < 2 &&
          value &&
          typeof value === "object" &&
          !Array.isArray(value)
        )
          scalarFields(record(value), `${label} · `, depth + 1);
      }
    }
    scalarFields(attrs);
    return {
      id: String(attrs.id ?? attrs.address ?? index),
      name: String(
        attrs.name ??
          attrs.market ??
          attrs.symbol ??
          attrs.address ??
          `Record ${index + 1}`,
      ),
      ...(image ? { image } : {}),
      values,
    };
  });
}
