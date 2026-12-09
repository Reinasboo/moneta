import { CoinGeckoError, requestCoinGeckoJson } from "@/lib/coingecko";

/**
 * The provider-facing capability registry. Keeping this in one place means the
 * UI, agents and scheduled jobs can share endpoint names, freshness rules and
 * honest availability states instead of each inventing its own integration.
 */
export type CoinGeckoCapabilityStatus = "integrated" | "provider-gated" | "not-tested";
export type CoinGeckoCapability = {
  id: string;
  family: string;
  endpoint: string;
  personal: boolean;
  business: boolean;
  status: CoinGeckoCapabilityStatus;
  refreshSeconds: number;
  note: string;
};

export const coingeckoCapabilities: readonly CoinGeckoCapability[] = [
  { id: "coin-search", family: "coins", endpoint: "/search", personal: true, business: true, status: "integrated", refreshSeconds: 60, note: "Asset discovery and identity." },
  { id: "coin-markets", family: "coins", endpoint: "/coins/markets", personal: true, business: true, status: "integrated", refreshSeconds: 60, note: "Spot price, market cap and volume." },
  { id: "coin-history", family: "coins", endpoint: "/coins/{id}/market_chart", personal: true, business: true, status: "integrated", refreshSeconds: 300, note: "Historical prices and performance." },
  { id: "global-market", family: "market", endpoint: "/global", personal: true, business: true, status: "integrated", refreshSeconds: 300, note: "Macro market context." },
  { id: "categories", family: "market", endpoint: "/coins/categories", personal: true, business: true, status: "integrated", refreshSeconds: 300, note: "Sector and category exposure." },
  { id: "exchanges", family: "venues", endpoint: "/exchanges", personal: true, business: true, status: "not-tested", refreshSeconds: 300, note: "CEX research is enabled when the plan exposes it." },
  { id: "derivatives", family: "venues", endpoint: "/derivatives", personal: true, business: true, status: "not-tested", refreshSeconds: 300, note: "Derivatives research is plan-dependent." },
  { id: "onchain-pools", family: "onchain", endpoint: "/onchain/networks/{network}/pools", personal: true, business: true, status: "provider-gated", refreshSeconds: 120, note: "Pool and liquidity research." },
  { id: "onchain-tokens", family: "onchain", endpoint: "/onchain/networks/{network}/tokens", personal: true, business: true, status: "provider-gated", refreshSeconds: 120, note: "Onchain token profiles and prices." },
  { id: "wallet-balances", family: "wallets", endpoint: "/onchain/wallets/{address}/balances", personal: true, business: true, status: "integrated", refreshSeconds: 300, note: "Read-only wallet holdings." },
  { id: "wallet-trades", family: "wallets", endpoint: "/onchain/networks/{network}/wallets/{address}/trades", personal: true, business: true, status: "integrated", refreshSeconds: 300, note: "Recent wallet trades." },
  { id: "wallet-transfers", family: "wallets", endpoint: "/onchain/networks/{network}/wallets/{address}/transfers", personal: true, business: true, status: "integrated", refreshSeconds: 300, note: "Token transfers; native SOL is provider-limited." },
  { id: "wallet-pnl", family: "wallets", endpoint: "/onchain/wallets/{address}/pnl", personal: true, business: true, status: "integrated", refreshSeconds: 900, note: "Provider-reported PnL, separate from Moneta methodology." },
  { id: "holders", family: "onchain", endpoint: "/onchain/networks/{network}/tokens/{address}/holders", personal: true, business: true, status: "provider-gated", refreshSeconds: 900, note: "Holder concentration where supported." },
  { id: "security", family: "onchain", endpoint: "/onchain/networks/{network}/tokens/{address}/info", personal: true, business: true, status: "provider-gated", refreshSeconds: 900, note: "Security indicators are risk signals, not guarantees." },
  { id: "rwa", family: "rwa", endpoint: "/rwa", personal: true, business: true, status: "not-tested", refreshSeconds: 900, note: "Tokenised real-world asset research." },
  { id: "nft", family: "nft", endpoint: "/nfts", personal: true, business: true, status: "not-tested", refreshSeconds: 900, note: "Collection markets; holdings need wallet evidence." },
  { id: "public-treasuries", family: "treasury", endpoint: "/companies/public-treasury", personal: true, business: true, status: "not-tested", refreshSeconds: 900, note: "Public treasury benchmarking." },
];

export function capability(id: string) {
  return coingeckoCapabilities.find((item) => item.id === id) ?? null;
}

export function capabilitiesFor(mode: "personal" | "business") {
  return coingeckoCapabilities.filter((item) => mode === "personal" ? item.personal : item.business);
}

function safeSegment(value: string, field: string) {
  const clean = value.trim();
  if (!clean || clean.length > 256 || /[\r\n]/.test(clean)) throw new Error(`${field} is invalid.`);
  return encodeURIComponent(clean);
}

export async function getPlatformCapability(
  id: string,
  input: { network?: string; address?: string; assetId?: string; query?: string; page?: number; perPage?: number; probe?: boolean } = {},
) {
  const item = capability(id);
  if (!item) throw new Error("Unknown CoinGecko capability.");
  if (item.status !== "integrated" && !input.probe) throw new CoinGeckoError("This capability needs an entitlement probe before it is enabled.", 403);
  const query: Record<string, string> = {};
  let endpoint = item.endpoint;
  if (id === "coin-search") { query.query = input.query?.trim() ?? ""; if (!query.query) throw new Error("A search query is required."); }
  if (id === "coin-history") endpoint = `/coins/${safeSegment(input.assetId ?? "", "assetId")}/market_chart`;
  if (id === "wallet-balances" || id === "wallet-pnl") endpoint = `/onchain/wallets/${safeSegment(input.address ?? "", "address")}/${id === "wallet-pnl" ? "pnl" : "balances"}`;
  if (id === "wallet-trades" || id === "wallet-transfers") endpoint = `/onchain/networks/${safeSegment(input.network ?? "solana", "network")}/wallets/${safeSegment(input.address ?? "", "address")}/${id === "wallet-trades" ? "trades" : "transfers"}`;
  if (id === "onchain-pools") endpoint = `/onchain/networks/${safeSegment(input.network ?? "solana", "network")}/pools`;
  if (id === "onchain-tokens") endpoint = `/onchain/networks/${safeSegment(input.network ?? "solana", "network")}/tokens`;
  if (id === "holders") endpoint = `/onchain/networks/${safeSegment(input.network ?? "solana", "network")}/tokens/${safeSegment(input.assetId ?? "", "assetId")}/holders`;
  if (id === "security") endpoint = `/onchain/networks/${safeSegment(input.network ?? "solana", "network")}/tokens/${safeSegment(input.assetId ?? "", "assetId")}/info`;
  if (id === "exchanges") endpoint = "/exchanges";
  if (id === "derivatives") endpoint = "/derivatives";
  if (id === "rwa") endpoint = "/rwa";
  if (id === "nft") endpoint = "/nfts/markets";
  if (id === "public-treasuries") endpoint = "/companies/public-treasury";
  if (input.network && id.startsWith("onchain-")) endpoint = endpoint.replace("{network}", safeSegment(input.network, "network"));
  if (input.assetId && endpoint.includes("{id}")) endpoint = endpoint.replace("{id}", safeSegment(input.assetId, "assetId"));
  if (input.query) query.query = input.query.trim();
  if (id === "coin-history") query.vs_currency = "usd";
  if (input.page) query.page = String(input.page);
  if (input.perPage) query.per_page = String(input.perPage);
  return requestCoinGeckoJson(endpoint, query);
}
