export type MarketCoin = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  priceUsd: number;
  change24h: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  marketCapRank: number | null;
};

export type GlobalMarketOverview = {
  activeCryptocurrencies: number;
  markets: number;
  totalMarketCapUsd: number;
  totalVolumeUsd: number;
  marketCapChangePercentage24hUsd: number | null;
  bitcoinDominance: number | null;
  updatedAt: number | null;
};

export type CoinSearchResult = {
  id: string;
  name: string;
  symbol: string;
  thumb: string;
  marketCapRank: number | null;
};

export type MarketChartSeries = {
  timestamp: number;
  value: number;
};

export type HistoricalMarketChart = {
  prices: MarketChartSeries[];
  marketCaps: MarketChartSeries[];
  volumes: MarketChartSeries[];
};

export type MarketCategory = {
  id: string;
  name: string;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  marketCapChange24hPercent: number | null;
};

type CoinGeckoMarketCoin = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  current_price: number | null;
  price_change_percentage_24h: number | null;
  market_cap: number | null;
  total_volume: number | null;
  market_cap_rank: number | null;
};

function getApiBaseUrl() {
  const configuredBase =
    process.env.COINGECKO_API_BASE_URL?.trim() ||
    "https://api.coingecko.com/api/v3";
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(configuredBase);
  } catch {
    throw new Error(
      "COINGECKO_API_BASE_URL must be a valid CoinGecko API URL.",
    );
  }

  const path = parsedUrl.pathname.replace(/\/+$/, "");
  const isAllowedHost =
    parsedUrl.hostname === "api.coingecko.com" ||
    parsedUrl.hostname === "pro-api.coingecko.com";
  if (
    parsedUrl.protocol !== "https:" ||
    !isAllowedHost ||
    parsedUrl.port ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash ||
    path !== "/api/v3"
  ) {
    throw new Error(
      "COINGECKO_API_BASE_URL must use the official CoinGecko API v3 origin.",
    );
  }

  return `${parsedUrl.origin}${path}`;
}

function getApiHeaders(baseUrl: string) {
  const headers = new Headers({
    accept: "application/json",
    "user-agent": "Moneta/0.1.0 (+https://github.com/Reinasboo/moneta)",
  });
  if (process.env.COINGECKO_API_KEY) {
    headers.set(
      new URL(baseUrl).hostname === "pro-api.coingecko.com"
        ? "x-cg-pro-api-key"
        : "x-cg-demo-api-key",
      process.env.COINGECKO_API_KEY,
    );
  }
  return headers;
}

export class CoinGeckoError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly providerMessage?: string,
  ) {
    super(message);
    this.name = "CoinGeckoError";
  }
}

export async function requestCoinGeckoJson(
  endpoint: string,
  parameters: Record<string, string>,
  refreshSeconds = 0,
): Promise<unknown> {
  if (
    !endpoint.startsWith("/") ||
    endpoint.includes("..") ||
    !/^\/[a-zA-Z0-9/_%.:-]+$/.test(endpoint)
  ) {
    throw new Error("CoinGecko endpoint path is invalid.");
  }

  const baseUrl = getApiBaseUrl();
  const url = new URL(`${baseUrl}${endpoint}`);
  url.search = new URLSearchParams(parameters).toString();
  const response = await fetch(url, {
    headers: getApiHeaders(baseUrl),
    ...(refreshSeconds > 0
      ? { next: { revalidate: refreshSeconds } }
      : { cache: "no-store" as const }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new CoinGeckoError(
      "CoinGecko data provider returned an error.",
      response.status,
      await getProviderErrorMessage(response),
    );
  }

  return response.json();
}

async function getProviderErrorMessage(
  response: Response,
): Promise<string | undefined> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
  if (!isRecord(payload)) return undefined;

  const status = isRecord(payload.status) ? payload.status : null;
  const message =
    typeof payload.error === "string"
      ? payload.error
      : status && typeof status.error_message === "string"
        ? status.error_message
        : undefined;
  if (!message) return undefined;

  const apiKey = process.env.COINGECKO_API_KEY;
  const redacted = apiKey ? message.split(apiKey).join("[redacted]") : message;
  return redacted.slice(0, 300);
}

function isMarketCoin(value: unknown): value is CoinGeckoMarketCoin {
  if (typeof value !== "object" || value === null) return false;
  const coin = value as Record<string, unknown>;

  return (
    typeof coin.id === "string" &&
    typeof coin.name === "string" &&
    typeof coin.symbol === "string" &&
    isHttpsUrl(coin.image) &&
    (typeof coin.current_price === "number" || coin.current_price === null) &&
    (typeof coin.price_change_percentage_24h === "number" ||
      coin.price_change_percentage_24h === null) &&
    (typeof coin.market_cap === "number" || coin.market_cap === null) &&
    (typeof coin.total_volume === "number" || coin.total_volume === null) &&
    (typeof coin.market_cap_rank === "number" || coin.market_cap_rank === null)
  );
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGlobalMarketPayload(value: unknown): value is {
  data: {
    active_cryptocurrencies: number;
    markets: number;
    total_market_cap: { usd: number };
    total_volume: { usd: number };
    market_cap_change_percentage_24h_usd: number | null;
    market_cap_percentage: { btc: number | null };
    updated_at: number | null;
  };
} {
  if (!isRecord(value) || !isRecord(value.data)) return false;
  const data = value.data;
  return (
    typeof data.active_cryptocurrencies === "number" &&
    typeof data.markets === "number" &&
    isRecord(data.total_market_cap) &&
    typeof data.total_market_cap.usd === "number" &&
    isRecord(data.total_volume) &&
    typeof data.total_volume.usd === "number" &&
    (typeof data.market_cap_change_percentage_24h_usd === "number" ||
      data.market_cap_change_percentage_24h_usd === null) &&
    isRecord(data.market_cap_percentage) &&
    (typeof data.market_cap_percentage.btc === "number" ||
      data.market_cap_percentage.btc === null) &&
    (typeof data.updated_at === "number" || data.updated_at === null)
  );
}

function isCoinSearchPayload(value: unknown): value is {
  coins: Array<{
    id: string;
    name: string;
    symbol: string;
    thumb: string;
    market_cap_rank: number | null;
  }>;
} {
  if (!isRecord(value) || !Array.isArray(value.coins)) return false;
  return value.coins.every(
    (coin) =>
      isRecord(coin) &&
      typeof coin.id === "string" &&
      typeof coin.name === "string" &&
      typeof coin.symbol === "string" &&
      isHttpsUrl(coin.thumb) &&
      (typeof coin.market_cap_rank === "number" ||
        coin.market_cap_rank === null),
  );
}

function isChartSeries(value: unknown): value is [number, number][] {
  return (
    Array.isArray(value) &&
    value.every(
      (point) =>
        Array.isArray(point) &&
        point.length === 2 &&
        typeof point[0] === "number" &&
        Number.isFinite(point[0]) &&
        typeof point[1] === "number" &&
        Number.isFinite(point[1]),
    )
  );
}

function isHistoricalMarketChart(value: unknown): value is {
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
} {
  return (
    isRecord(value) &&
    isChartSeries(value.prices) &&
    isChartSeries(value.market_caps) &&
    isChartSeries(value.total_volumes)
  );
}

function isMarketCategory(value: unknown): value is {
  id: string;
  name: string;
  market_cap: number | null;
  volume_24h: number | null;
  market_cap_change_24h: number | null;
} {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    (typeof value.market_cap === "number" || value.market_cap === null) &&
    (typeof value.volume_24h === "number" || value.volume_24h === null) &&
    (typeof value.market_cap_change_24h === "number" ||
      value.market_cap_change_24h === null)
  );
}

export async function getMarketOverview(perPage = 50): Promise<MarketCoin[]> {
  const baseUrl = getApiBaseUrl();
  const url = new URL(`${baseUrl}/coins/markets`);
  url.search = new URLSearchParams({
    vs_currency: "usd",
    order: "market_cap_desc",
    per_page: String(perPage),
    page: "1",
    sparkline: "false",
    price_change_percentage: "24h",
  }).toString();

  const response = await fetch(url, {
    headers: getApiHeaders(baseUrl),
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new CoinGeckoError(
      "Market data provider returned an error.",
      response.status,
      await getProviderErrorMessage(response),
    );
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload) || !payload.every(isMarketCoin)) {
    throw new CoinGeckoError(
      "Market data provider returned an unexpected response.",
      502,
    );
  }

  return payload
    .filter(
      (coin): coin is CoinGeckoMarketCoin & { current_price: number } =>
        typeof coin.current_price === "number",
    )
    .map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol.toUpperCase(),
      image: coin.image,
      priceUsd: coin.current_price,
      change24h: coin.price_change_percentage_24h,
      marketCapUsd: coin.market_cap,
      volume24hUsd: coin.total_volume,
      marketCapRank: coin.market_cap_rank,
    }));
}

export async function getGlobalMarketOverview(): Promise<GlobalMarketOverview> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/global`, {
    headers: getApiHeaders(baseUrl),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new CoinGeckoError(
      "Global market data provider returned an error.",
      response.status,
      await getProviderErrorMessage(response),
    );
  }

  const payload: unknown = await response.json();
  if (!isGlobalMarketPayload(payload)) {
    throw new CoinGeckoError(
      "Global market data provider returned an unexpected response.",
      502,
    );
  }

  return {
    activeCryptocurrencies: payload.data.active_cryptocurrencies,
    markets: payload.data.markets,
    totalMarketCapUsd: payload.data.total_market_cap.usd,
    totalVolumeUsd: payload.data.total_volume.usd,
    marketCapChangePercentage24hUsd:
      payload.data.market_cap_change_percentage_24h_usd,
    bitcoinDominance: payload.data.market_cap_percentage.btc,
    updatedAt: payload.data.updated_at,
  };
}

export async function searchCoins(query: string): Promise<CoinSearchResult[]> {
  const baseUrl = getApiBaseUrl();
  const url = new URL(`${baseUrl}/search`);
  url.searchParams.set("query", query);

  const response = await fetch(url, {
    headers: getApiHeaders(baseUrl),
    next: { revalidate: 60 },
  });
  if (!response.ok) {
    throw new CoinGeckoError(
      "Coin search provider returned an error.",
      response.status,
      await getProviderErrorMessage(response),
    );
  }

  const payload: unknown = await response.json();
  if (!isCoinSearchPayload(payload)) {
    throw new CoinGeckoError(
      "Coin search provider returned an unexpected response.",
      502,
    );
  }

  return payload.coins.slice(0, 20).map((coin) => ({
    id: coin.id,
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    thumb: coin.thumb,
    marketCapRank: coin.market_cap_rank,
  }));
}

export async function getHistoricalMarketChart(
  coinId: string,
  days: string,
): Promise<HistoricalMarketChart> {
  const baseUrl = getApiBaseUrl();
  const url = new URL(
    `${baseUrl}/coins/${encodeURIComponent(coinId)}/market_chart`,
  );
  url.searchParams.set("vs_currency", "usd");
  url.searchParams.set("days", days);

  const response = await fetch(url, {
    headers: getApiHeaders(baseUrl),
    next: { revalidate: 300 },
  });
  if (!response.ok) {
    throw new CoinGeckoError(
      "Historical market data provider returned an error.",
      response.status,
      await getProviderErrorMessage(response),
    );
  }

  const payload: unknown = await response.json();
  if (!isHistoricalMarketChart(payload)) {
    throw new CoinGeckoError(
      "Historical market data provider returned an unexpected response.",
      502,
    );
  }

  const normalize = (series: [number, number][]) =>
    series.map(([timestamp, value]) => ({ timestamp, value }));
  return {
    prices: normalize(payload.prices),
    marketCaps: normalize(payload.market_caps),
    volumes: normalize(payload.total_volumes),
  };
}

export async function getMarketCategories(): Promise<MarketCategory[]> {
  const baseUrl = getApiBaseUrl();
  const url = new URL(`${baseUrl}/coins/categories`);
  url.search = new URLSearchParams({
    order: "market_cap_desc",
    per_page: "20",
    page: "1",
  }).toString();

  const response = await fetch(url, {
    headers: getApiHeaders(baseUrl),
    next: { revalidate: 300 },
  });
  if (!response.ok) {
    throw new CoinGeckoError(
      "Market category provider returned an error.",
      response.status,
      await getProviderErrorMessage(response),
    );
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload) || !payload.every(isMarketCategory)) {
    throw new CoinGeckoError(
      "Market category provider returned an unexpected response.",
      502,
    );
  }

  return payload.slice(0, 20).map((category) => ({
    id: category.id,
    name: category.name,
    marketCapUsd: category.market_cap,
    volume24hUsd: category.volume_24h,
    marketCapChange24hPercent: category.market_cap_change_24h,
  }));
}
