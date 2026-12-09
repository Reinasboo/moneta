import { getPlatformCapability } from "./coingecko-platform";

export type MarketStory = { id: string; title: string; summary: string; meaning: string; question: string; pool: string; token: string | null; liquidityUsd: number | null; volumeUsd: number | null; change24h: number | null; sourceUrl: string; observedAt: string };
const finite = (value: unknown): number | null => value === null || value === undefined || value === "" ? null : Number.isFinite(Number(value)) ? Number(value) : null;
const dollars = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" }).format(value);

export function storiesFromPools(payload: unknown, observedAt: string): MarketStory[] {
  const records = (payload as { data?: unknown[] })?.data;
  if (!Array.isArray(records)) throw new Error("Pool research is unavailable.");
  return records.slice(0, 8).flatMap((raw) => {
    const row = raw as { id?: string; attributes?: Record<string, any>; relationships?: Record<string, any> };
    const a = row.attributes;
    if (!a || typeof a.address !== "string" || typeof a.name !== "string") return [];
    const liquidity = finite(a.reserve_in_usd);
    const volume = finite(a.volume_usd?.h24);
    const change = finite(a.price_change_percentage?.h24);
    const tokenId = row.relationships?.base_token?.data?.id;
    return [{ id: a.address, pool: a.address, token: typeof tokenId === "string" ? tokenId.replace(/^solana_/, "") : null,
      title: change === null ? `${a.name}: look beyond the price` : `${a.name} ${change >= 0 ? "rose" : "fell"} ${Math.abs(change).toFixed(1)}% in 24 hours`,
      summary: `${volume === null ? "Trading volume was unavailable" : `${dollars(volume)} traded in this pool over 24 hours`}. ${liquidity === null ? "Pool liquidity was unavailable." : `Its latest reported liquidity is ${dollars(liquidity)}.`}`,
      meaning: liquidity !== null && volume !== null && liquidity > 0 && volume > liquidity ? "A day of trading exceeded the pool's current liquidity. Activity is high relative to the pool size; look at both before interpreting the price move." : "Price movement is one part of the picture. Compare trading activity with the pool's size and check other pools for the same token.",
      question: "Is this token's market becoming stronger or more fragile?",
      liquidityUsd: liquidity, volumeUsd: volume, change24h: change,
      sourceUrl: `https://www.geckoterminal.com/solana/pools/${encodeURIComponent(a.address)}`, observedAt }];
  });
}

export async function getMarketStories() {
  const payload = await getPlatformCapability("trending-pools", { network: "solana" });
  return storiesFromPools(payload, new Date().toISOString());
}
