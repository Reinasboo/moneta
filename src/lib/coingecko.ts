export type MarketCoin = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  priceUsd: number;
  change24h: number | null;
  marketCapRank: number | null;
};

type CoinGeckoMarketCoin = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  current_price: number | null;
  price_change_percentage_24h: number | null;
  market_cap_rank: number | null;
};

export class CoinGeckoError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "CoinGeckoError";
  }
}

function isMarketCoin(value: unknown): value is CoinGeckoMarketCoin {
  if (typeof value !== "object" || value === null) return false;
  const coin = value as Record<string, unknown>;

  return (
    typeof coin.id === "string" &&
    typeof coin.name === "string" &&
    typeof coin.symbol === "string" &&
    typeof coin.image === "string" &&
    (typeof coin.current_price === "number" || coin.current_price === null) &&
    (typeof coin.price_change_percentage_24h === "number" ||
      coin.price_change_percentage_24h === null) &&
    (typeof coin.market_cap_rank === "number" || coin.market_cap_rank === null)
  );
}

export async function getMarketOverview(): Promise<MarketCoin[]> {
  const baseUrl =
    process.env.COINGECKO_API_BASE_URL?.replace(/\/+$/, "") ??
    "https://api.coingecko.com/api/v3";
  const url = new URL(`${baseUrl}/coins/markets`);
  url.search = new URLSearchParams({
    vs_currency: "usd",
    order: "market_cap_desc",
    per_page: "5",
    page: "1",
    sparkline: "false",
    price_change_percentage: "24h",
  }).toString();

  const headers = new Headers({ accept: "application/json" });
  if (process.env.COINGECKO_API_KEY) {
    headers.set(
      baseUrl.includes("pro-api.coingecko.com")
        ? "x-cg-pro-api-key"
        : "x-cg-demo-api-key",
      process.env.COINGECKO_API_KEY,
    );
  }

  const response = await fetch(url, {
    headers,
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new CoinGeckoError("Market data provider returned an error.", response.status);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload) || !payload.every(isMarketCoin)) {
    throw new CoinGeckoError("Market data provider returned an unexpected response.", 502);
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
      marketCapRank: coin.market_cap_rank,
    }));
}
