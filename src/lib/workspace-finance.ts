import type { SupabaseClient } from "@supabase/supabase-js";
import type { WalletBalance } from "./coingecko-wallet";
import { sumDecimalStrings } from "./financial-intelligence";

export async function getWorkspaceFinance(
  db: SupabaseClient,
  workspaceId: string,
) {
  const { data: workspace, error: workspaceError } = await db
    .from("workspaces")
    .select("id,name,type,base_currency")
    .eq("id", workspaceId)
    .single();
  if (workspaceError || !workspace)
    throw new Error("Workspace not found or access denied.");
  const [
    { data: wallets, error: walletsError },
    { data: snapshots, error: snapshotsError },
    { data: events, error: eventsError },
  ] = await Promise.all([
    db
      .from("wallets")
      .select("id,label,address,network,status")
      .eq("workspace_id", workspaceId),
    db
      .from("latest_wallet_snapshots")
      .select("id,wallet_id,observed_at,balances,provider_pnl,coverage")
      .eq("workspace_id", workspaceId)
      .order("observed_at", { ascending: false })
      .limit(1000),
    db
      .from("financial_events")
      .select(
        "id,wallet_id,transaction_hash,network,occurred_at,event_type,classification,direction,asset_address,quantity,value_usd,evidence",
      )
      .eq("workspace_id", workspaceId)
      .order("occurred_at", { ascending: false })
      .limit(1000),
  ]);
  if (walletsError || snapshotsError || eventsError)
    throw new Error("Financial records could not be loaded.");
  const active = (wallets ?? []).filter((wallet) => wallet.status === "active");
  const latest = new Map<string, NonNullable<typeof snapshots>[number]>();
  for (const snapshot of snapshots ?? [])
    if (!latest.has(snapshot.wallet_id))
      latest.set(snapshot.wallet_id, snapshot);
  const holdings: Array<
    WalletBalance & { walletId: string; walletName: string; observedAt: string }
  > = [];
  const missingWallets: string[] = [];
  const staleWallets: string[] = [];
  let incomplete = false;
  for (const wallet of active) {
    const snapshot = latest.get(wallet.id);
    if (!snapshot) {
      missingWallets.push(wallet.label);
      continue;
    }
    if (Date.now() - Date.parse(snapshot.observed_at) > 86400000)
      staleWallets.push(wallet.label);
    if (snapshot.coverage?.balancesComplete !== true) incomplete = true;
    for (const holding of snapshot.balances as WalletBalance[])
      holdings.push({
        ...holding,
        walletId: wallet.id,
        walletName: wallet.label,
        observedAt: snapshot.observed_at,
      });
  }
  const priced = holdings.filter((item) => item.valueUsd !== null);
  const totalValueUsd =
    (active.length > 0 && active.every((wallet) => !latest.has(wallet.id))) ||
    (holdings.length > 0 && priced.length === 0)
      ? null
      : sumDecimalStrings(priced.map((item) => item.valueUsd!));
  return {
    workspace,
    wallets: active,
    holdings,
    events: events ?? [],
    totalValueUsd,
    status:
      missingWallets.length ||
      staleWallets.length ||
      incomplete ||
      priced.length < holdings.length
        ? "partial"
        : active.length
          ? "complete"
          : "empty",
    missingWallets,
    staleWallets,
    unpricedHoldings: holdings.length - priced.length,
    methodology: "sum-of-latest-active-wallet-token-values-v1",
    snapshots: [...latest.values()]
      .filter((item) => active.some((wallet) => wallet.id === item.wallet_id))
      .map((item) => ({
        id: item.id,
        walletId: item.wallet_id,
        observedAt: item.observed_at,
        coverage: item.coverage,
      })),
    asOf: new Date().toISOString(),
  };
}
