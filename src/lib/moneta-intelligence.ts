import type { SupabaseClient } from "@supabase/supabase-js";
import { getWorkspaceFinance } from "./workspace-finance";

type Finance = Awaited<ReturnType<typeof getWorkspaceFinance>>;

const numberValue = (value: unknown) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Converts provider records into user-facing decisions and review queues. */
export async function getWorkspaceIntelligence(
  db: SupabaseClient,
  workspaceId: string,
) {
  const finance = await getWorkspaceFinance(db, workspaceId);
  const [historyResult, labelsResult] = await Promise.all([
    db
      .from("wallet_snapshots")
      .select("wallet_id,observed_at,balances,coverage")
      .eq("workspace_id", workspaceId)
      .order("observed_at", { ascending: false })
      .limit(200),
    db
      .from("wallet_labels")
      .select("address,label,purpose")
      .eq("workspace_id", workspaceId)
      .limit(200),
  ]);
  const history = historyResult.data ?? [];
  const labels = labelsResult.data ?? [];
  const previousByWallet = new Map<string, (typeof history)[number]>();
  for (const snapshot of history) {
    if (!previousByWallet.has(snapshot.wallet_id)) previousByWallet.set(snapshot.wallet_id, snapshot);
  }
  const currentByWallet = new Map(finance.snapshots.map((item) => [item.walletId, item]));
  let opening = 0;
  let closing = numberValue(finance.totalValueUsd);
  for (const [walletId, current] of currentByWallet) {
    const prior = history.find((item) => item.wallet_id === walletId && item.observed_at < current.observedAt);
    if (!prior) continue;
    for (const holding of (prior.balances ?? []) as Array<{ valueUsd?: number | string | null }>) opening += numberValue(holding.valueUsd);
  }
  const changes = finance.events.reduce<Record<string, number>>((acc, event) => {
    const key = event.classification || "unclassified";
    acc[key] = (acc[key] ?? 0) + numberValue(event.value_usd);
    return acc;
  }, {});
  const exposure = finance.holdings.reduce<Record<string, { valueUsd: number; quantity: number; wallets: Set<string> }>>((acc, holding) => {
    const key = holding.symbol || holding.name || holding.tokenAddress;
    const item = acc[key] ?? { valueUsd: 0, quantity: 0, wallets: new Set<string>() };
    item.valueUsd += numberValue(holding.valueUsd);
    item.quantity += numberValue(holding.balance);
    item.wallets.add(holding.walletId);
    acc[key] = item;
    return acc;
  }, {});
  const total = closing || 1;
  const concentration = Object.entries(exposure).map(([asset, item]) => ({ asset, valueUsd: item.valueUsd, quantity: item.quantity, walletCount: item.wallets.size, share: item.valueUsd / total })).sort((a, b) => b.valueUsd - a.valueUsd);
  const unresolved = finance.events.filter((event) => event.classification === "unclassified").length;
  const stale = finance.staleWallets.length;
  const coverage = finance.status === "complete" ? "complete" : "partial";
  return {
    workspace: finance.workspace,
    asOf: finance.asOf,
    briefing: {
      openingValueUsd: opening || null,
      closingValueUsd: finance.totalValueUsd,
      changeValueUsd: opening ? closing - opening : null,
      unresolved,
      staleWallets: stale,
      coverage,
      headline: finance.totalValueUsd === null ? "Import a wallet to build your first financial brief." : unresolved ? `${unresolved} movement${unresolved === 1 ? "" : "s"} need${unresolved === 1 ? "s" : ""} your review.` : "Your tracked financial picture is up to date.",
    },
    flow: { byClassification: changes, eventCount: finance.events.length, recent: finance.events.slice(0, 8) },
    exposure: concentration.slice(0, 12),
    attention: [
      ...(finance.missingWallets.length ? [{ kind: "import", title: "Wallets waiting for their first import", detail: finance.missingWallets.join(", ") }] : []),
      ...(stale ? [{ kind: "freshness", title: "Some balances are more than a day old", detail: finance.staleWallets.join(", ") }] : []),
      ...(unresolved ? [{ kind: "review", title: "Movements need a classification", detail: `${unresolved} unclassified event${unresolved === 1 ? "" : "s"}` }] : []),
      ...(concentration[0]?.share > 0.5 ? [{ kind: "exposure", title: `${concentration[0].asset} is your largest exposure`, detail: `${Math.round(concentration[0].share * 100)}% of priced holdings` }] : []),
    ],
    scenarios: [10, 20, 30].map((shock) => ({ shock, valueUsd: finance.totalValueUsd === null ? null : closing * (1 - shock / 100), deltaUsd: finance.totalValueUsd === null ? null : -(closing * shock / 100) })),
    researchQueue: concentration.slice(0, 5).map((item) => ({ asset: item.asset, prompts: ["What changed in its market?", "Where is the available liquidity?", "Who is holding or trading it?"] })),
    labels,
    limitations: [
      ...(opening ? [] : ["Historical comparison begins after Moneta has recorded more than one snapshot."]),
      ...(finance.unpricedHoldings ? [`${finance.unpricedHoldings} holding${finance.unpricedHoldings === 1 ? "" : "s"} have no current price.`] : []),
      ...(coverage === "partial" ? ["Some wallet or activity coverage is incomplete."] : []),
    ],
  };
}
