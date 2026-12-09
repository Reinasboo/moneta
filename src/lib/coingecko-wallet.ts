import { CoinGeckoError, requestCoinGeckoJson } from "@/lib/coingecko";
import { isSolanaPublicKey } from "@/lib/solana";

const walletNetwork = "solana";
const maximumPageSize = 100;
const decimalPattern = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

export type WalletBalance = {
  network: string;
  tokenAddress: string;
  tokenType: string;
  name: string | null;
  symbol: string | null;
  decimals: number | null;
  coinGeckoCoinId: string | null;
  rawBalance: string;
  balance: string | null;
  priceUsd: string | null;
  valueUsd: string | null;
  priceChange24hPercent: number | null;
  totalReserveUsd: string | null;
};

export type WalletBalanceSnapshot = {
  walletAddress: string;
  totalValueUsd: string | null;
  totalHoldings: number;
  networks: Array<{
    network: string;
    valueUsd: string | null;
    holdings: number;
    lastUpdatedAt: string | null;
  }>;
  balances: WalletBalance[];
  page: number;
  perPage: number;
  hasMore: boolean | null;
  source: "coingecko";
  observedAt: string;
};

export type WalletTrade = {
  id: string;
  blockNumber: number | null;
  blockTimestamp: string;
  transactionHash: string;
  traderAddress: string | null;
  kind: string;
  fromTokenAddress: string | null;
  fromTokenAmount: string | null;
  toTokenAddress: string | null;
  toTokenAmount: string | null;
  fromTokenPriceUsd: string | null;
  toTokenPriceUsd: string | null;
  volumeUsd: string | null;
  poolAddress: string | null;
  poolDex: string | null;
  anomalous: boolean | null;
};

export type WalletTransfer = {
  id: string;
  blockNumber: number | null;
  blockTimestamp: string;
  transactionHash: string;
  direction: "in" | "out";
  tokenAddress: string;
  amountRaw: string;
  amount: string | null;
  fromAddress: string;
  toAddress: string;
  name: string | null;
  symbol: string | null;
  decimals: number | null;
};

export type WalletPage<T> = {
  walletAddress: string;
  network: string;
  data: T[];
  nextCursor: string | null;
  source: "coingecko";
  observedAt: string;
};

export type ProviderReportedWalletPnl = {
  walletAddress: string;
  methodology: "provider_reported";
  totalRealizedPnlUsd: string | null;
  totalUnrealizedPnlUsd: string | null;
  totalTokens: number;
  networks: Array<{
    network: string;
    realizedPnlUsd: string | null;
    unrealizedPnlUsd: string | null;
    tokens: number;
  }>;
  tokenStats: Array<{
    network: string;
    tokenAddress: string;
    name: string | null;
    symbol: string | null;
    decimals: number | null;
    realizedPnlUsd: string | null;
    unrealizedPnlUsd: string | null;
    averageBuyPriceUsd: string | null;
    averageSellPriceUsd: string | null;
    totalBuyCount: number;
    totalSellCount: number;
    totalBuyTokenAmount: string | null;
    totalSellTokenAmount: string | null;
    totalBuyUsd: string | null;
    totalSellUsd: string | null;
  }>;
  page: number;
  perPage: number;
  hasMore: boolean | null;
  source: "coingecko";
  observedAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function failShape(): never {
  throw new CoinGeckoError(
    "CoinGecko wallet data returned an unexpected response.",
    502,
  );
}

function stringField(
  record: Record<string, unknown>,
  key: string,
): string {
  const value = record[key];
  if (typeof value !== "string" || value.length > 10000) return failShape();
  return value;
}

function nullableStringField(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== "string" || value.length > 10000) return failShape();
  return value;
}

function decimalField(
  record: Record<string, unknown>,
  key: string,
): string {
  const value = record[key];
  const normalized = typeof value === "number" && Number.isFinite(value)
    ? String(value)
    : value;
  if (
    typeof normalized !== "string" ||
    normalized.length > 200 ||
    !decimalPattern.test(normalized)
  ) {
    return failShape();
  }
  return normalized;
}

function rawIntegerField(
  record: Record<string, unknown>,
  key: string,
) {
  const value = stringField(record, key);
  if (!/^\d+$/.test(value)) return failShape();
  return value;
}

function nullableDecimalField(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  if (value === null) return null;
  return decimalField(record, key);
}

function numberField(
  record: Record<string, unknown>,
  key: string,
): number {
  const value = record[key];
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failShape();
  }
  return value;
}

function nullableNumberField(
  record: Record<string, unknown>,
  key: string,
): number | null {
  const value = record[key];
  if (value === null) return null;
  return numberField(record, key);
}

function nullablePercentField(
  record: Record<string, unknown>,
  key: string,
): number | null {
  if (record[key] === null) return null;
  const value = Number(decimalField(record, key));
  if (!Number.isFinite(value)) return failShape();
  return value;
}

function nullableBooleanField(
  record: Record<string, unknown>,
  key: string,
): boolean | null {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== "boolean") return failShape();
  return value;
}

function recordField(
  record: Record<string, unknown>,
  key: string,
): Record<string, unknown> {
  const value = record[key];
  if (!isRecord(value)) return failShape();
  return value;
}

function arrayField(
  record: Record<string, unknown>,
  key: string,
): unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) return failShape();
  return value;
}

function responseData(payload: unknown): Record<string, unknown> {
  if (!isRecord(payload) || !isRecord(payload.data)) return failShape();
  return payload.data;
}

function responseAttributes(payload: unknown): Record<string, unknown> {
  return recordField(responseData(payload), "attributes");
}

function parseIsoDate(value: string) {
  return Number.isFinite(Date.parse(value));
}

function validateWalletRequest(address: string, page: number, perPage: number) {
  if (!isSolanaPublicKey(address)) {
    throw new Error("A valid Solana wallet address is required.");
  }
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new Error("Wallet page must be a positive integer.");
  }
  if (
    !Number.isSafeInteger(perPage) ||
    perPage < 1 ||
    perPage > maximumPageSize
  ) {
    throw new Error(`Wallet page size must be between 1 and ${maximumPageSize}.`);
  }
}

function hasMorePages(payload: unknown) {
  if (!isRecord(payload)) return failShape();
  if (payload.links === undefined) return null;
  const links = recordField(payload, "links");
  if (links.next === null) return false;
  if (typeof links.next !== "string") return failShape();
  return links.next.length > 0;
}

function nextCursor(payload: unknown) {
  if (!isRecord(payload)) return failShape();
  const meta = recordField(payload, "meta");
  return nullableStringField(meta, "next_cursor");
}

function parseBalance(value: unknown): WalletBalance {
  if (!isRecord(value)) return failShape();
  return {
    network: stringField(value, "network"),
    tokenAddress: stringField(value, "address"),
    tokenType: stringField(value, "token_type"),
    name: nullableStringField(value, "name"),
    symbol: nullableStringField(value, "symbol"),
    decimals: nullableNumberField(value, "decimals"),
    coinGeckoCoinId: nullableStringField(value, "coingecko_coin_id"),
    rawBalance: rawIntegerField(value, "balance_raw"),
    balance: nullableDecimalField(value, "balance"),
    priceUsd: nullableDecimalField(value, "price_usd"),
    valueUsd: nullableDecimalField(value, "value_usd"),
    priceChange24hPercent: nullablePercentField(
      value,
      "h24_price_change_percentage",
    ),
    totalReserveUsd: nullableDecimalField(value, "total_reserve_in_usd"),
  };
}

function parseTrade(value: unknown): WalletTrade {
  if (
    !isRecord(value) ||
    value.type !== "trade" ||
    !isRecord(value.attributes)
  ) {
    return failShape();
  }
  const attributes = value.attributes;
  const blockTimestamp = stringField(attributes, "block_timestamp");
  if (!parseIsoDate(blockTimestamp)) return failShape();
  return {
    id: stringField(value, "id"),
    blockNumber: nullableNumberField(attributes, "block_number"),
    blockTimestamp,
    transactionHash: stringField(attributes, "tx_hash"),
    traderAddress: nullableStringField(attributes, "tx_from_address"),
    kind: stringField(attributes, "kind"),
    fromTokenAddress: nullableStringField(attributes, "from_token_address"),
    fromTokenAmount: nullableDecimalField(attributes, "from_token_amount"),
    toTokenAddress: nullableStringField(attributes, "to_token_address"),
    toTokenAmount: nullableDecimalField(attributes, "to_token_amount"),
    fromTokenPriceUsd: nullableDecimalField(
      attributes,
      "price_from_in_usd",
    ),
    toTokenPriceUsd: nullableDecimalField(attributes, "price_to_in_usd"),
    volumeUsd: nullableDecimalField(attributes, "volume_in_usd"),
    poolAddress: nullableStringField(attributes, "pool_address"),
    poolDex: nullableStringField(attributes, "pool_dex"),
    anomalous: nullableBooleanField(attributes, "is_anomalous"),
  };
}

function parseTransfer(value: unknown): WalletTransfer {
  if (
    !isRecord(value) ||
    value.type !== "transfer" ||
    !isRecord(value.attributes)
  ) {
    return failShape();
  }
  const attributes = value.attributes;
  const direction = attributes.direction;
  const blockTimestamp = stringField(attributes, "block_timestamp");
  if (
    (direction !== "in" && direction !== "out") ||
    !parseIsoDate(blockTimestamp)
  ) {
    return failShape();
  }
  return {
    id: stringField(value, "id"),
    blockNumber: nullableNumberField(attributes, "block_number"),
    blockTimestamp,
    transactionHash: stringField(attributes, "tx_hash"),
    direction,
    tokenAddress: stringField(attributes, "token_address"),
    amountRaw: rawIntegerField(attributes, "amount_raw"),
    amount: nullableDecimalField(attributes, "amount"),
    fromAddress: stringField(attributes, "from_address"),
    toAddress: stringField(attributes, "to_address"),
    name: nullableStringField(attributes, "name"),
    symbol: nullableStringField(attributes, "symbol"),
    decimals: nullableNumberField(attributes, "decimals"),
  };
}

export async function getWalletBalances(
  address: string,
  page = 1,
  perPage = 50,
): Promise<WalletBalanceSnapshot> {
  validateWalletRequest(address, page, perPage);
  const payload = await requestCoinGeckoJson(
    `/onchain/wallets/${encodeURIComponent(address)}/balances`,
    {
      networks: walletNetwork,
      sort: "value_usd_desc",
      page: String(page),
      per_page: String(perPage),
    },
  );
  const attributes = responseAttributes(payload);
  const networks = arrayField(attributes, "networks").map((value) => {
    if (!isRecord(value)) return failShape();
    const lastUpdatedAt = nullableStringField(value, "last_updated_at");
    if (lastUpdatedAt !== null && !parseIsoDate(lastUpdatedAt)) return failShape();
    return {
      network: stringField(value, "network"),
      valueUsd: nullableDecimalField(value, "value_usd"),
      holdings: numberField(value, "holdings"),
      lastUpdatedAt,
    };
  });

  const walletAddress = stringField(attributes, "wallet_address");
  if (walletAddress !== address) return failShape();
  return {
    walletAddress,
    totalValueUsd: nullableDecimalField(attributes, "total_value_usd"),
    totalHoldings: numberField(attributes, "total_holdings"),
    networks,
    balances: arrayField(attributes, "balances").map(parseBalance),
    page,
    perPage,
    hasMore: hasMorePages(payload),
    source: "coingecko",
    observedAt: new Date().toISOString(),
  };
}

async function getWalletMovements(
  address: string,
  kind: "trades" | "transfers",
  cursor: string | null,
  perPage: number,
  cacheSeconds = 0,
): Promise<{ records: unknown[]; nextCursor: string | null }> {
  validateWalletRequest(address, 1, perPage);
  if (
    !Number.isSafeInteger(cacheSeconds) ||
    cacheSeconds < 0 ||
    cacheSeconds > 3600
  ) {
    throw new Error("Wallet movement cache duration is invalid.");
  }
  if (cursor !== null && (!cursor.trim() || cursor.length > 2048)) {
    throw new Error("Wallet pagination cursor is invalid.");
  }

  const endpoint =
    `/onchain/networks/${walletNetwork}/wallets/` +
    `${encodeURIComponent(address)}/${kind}`;
  const payload = await requestCoinGeckoJson(
    endpoint,
    {
      per_page: String(perPage),
      ...(cursor ? { cursor } : {}),
    },
    cacheSeconds,
  );
  if (!isRecord(payload) || !Array.isArray(payload.data)) return failShape();
  return {
    records: payload.data,
    nextCursor: nextCursor(payload),
  };
}

export async function getWalletTrades(
  address: string,
  cursor: string | null,
  perPage = 50,
): Promise<WalletPage<WalletTrade>> {
  const result = await getWalletMovements(address, "trades", cursor, perPage);
  return {
    walletAddress: address,
    network: walletNetwork,
    data: result.records.map(parseTrade),
    nextCursor: result.nextCursor,
    source: "coingecko",
    observedAt: new Date().toISOString(),
  };
}

export async function getWalletTransfers(
  address: string,
  cursor: string | null,
  perPage = 50,
  cacheSeconds = 0,
): Promise<WalletPage<WalletTransfer>> {
  const result = await getWalletMovements(
    address,
    "transfers",
    cursor,
    perPage,
    cacheSeconds,
  );
  return {
    walletAddress: address,
    network: walletNetwork,
    data: result.records.map(parseTransfer),
    nextCursor: result.nextCursor,
    source: "coingecko",
    observedAt: new Date().toISOString(),
  };
}

function parsePnlNetwork(value: unknown) {
  if (!isRecord(value)) return failShape();
  return {
    network: stringField(value, "network"),
    realizedPnlUsd: nullableDecimalField(value, "realized_pnl_usd"),
    unrealizedPnlUsd: nullableDecimalField(value, "unrealized_pnl_usd"),
    tokens: numberField(value, "tokens"),
  };
}

function parsePnlToken(value: unknown): ProviderReportedWalletPnl["tokenStats"][number] {
  if (!isRecord(value)) return failShape();
  return {
    network: stringField(value, "network"),
    tokenAddress: stringField(value, "address"),
    name: nullableStringField(value, "name"),
    symbol: nullableStringField(value, "symbol"),
    decimals: nullableNumberField(value, "decimals"),
    realizedPnlUsd: nullableDecimalField(value, "realized_pnl_usd"),
    unrealizedPnlUsd: nullableDecimalField(value, "unrealized_pnl_usd"),
    averageBuyPriceUsd: nullableDecimalField(value, "average_buy_price_usd"),
    averageSellPriceUsd: nullableDecimalField(value, "average_sell_price_usd"),
    totalBuyCount: numberField(value, "total_buy_count"),
    totalSellCount: numberField(value, "total_sell_count"),
    totalBuyTokenAmount: nullableDecimalField(value, "total_buy_token_amount"),
    totalSellTokenAmount: nullableDecimalField(value, "total_sell_token_amount"),
    totalBuyUsd: nullableDecimalField(value, "total_buy_usd"),
    totalSellUsd: nullableDecimalField(value, "total_sell_usd"),
  };
}

export async function getProviderReportedWalletPnl(
  address: string,
  page = 1,
  perPage = 50,
): Promise<ProviderReportedWalletPnl> {
  validateWalletRequest(address, page, perPage);
  const payload = await requestCoinGeckoJson(
    `/onchain/wallets/${encodeURIComponent(address)}/pnl`,
    {
      networks: walletNetwork,
      sort: "realized_pnl_usd_desc",
      page: String(page),
      per_page: String(perPage),
    },
  );
  const attributes = responseAttributes(payload);
  const walletAddress = stringField(attributes, "wallet_address");
  if (walletAddress !== address) return failShape();
  return {
    walletAddress,
    methodology: "provider_reported",
    totalRealizedPnlUsd: nullableDecimalField(
      attributes,
      "total_realized_pnl_usd",
    ),
    totalUnrealizedPnlUsd: nullableDecimalField(
      attributes,
      "total_unrealized_pnl_usd",
    ),
    totalTokens: numberField(attributes, "total_tokens"),
    networks: arrayField(attributes, "networks").map(parsePnlNetwork),
    tokenStats: arrayField(attributes, "token_stats").map(parsePnlToken),
    page,
    perPage,
    hasMore: hasMorePages(payload),
    source: "coingecko",
    observedAt: new Date().toISOString(),
  };
}
