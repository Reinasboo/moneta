import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getWalletBalances,
  getWalletTrades,
  getWalletTransfers,
  getProviderReportedWalletPnl,
  type WalletBalance,
  type WalletTransfer,
  type WalletTrade,
} from "./coingecko-wallet";
import { isSolanaPublicKey } from "./solana";
import { getHeliusNativeActivity } from "./helius-activity";

export function reconstructTransfers(
  transfers: WalletTransfer[],
  wallet: { id: string; workspace_id: string; address: string },
  ownedAddresses: Set<string>,
) {
  return transfers.map((transfer) => {
    const internal =
      ownedAddresses.has(transfer.fromAddress) &&
      ownedAddresses.has(transfer.toAddress);
    return {
      workspace_id: wallet.workspace_id,
      wallet_id: wallet.id,
      source_id: transfer.id,
      transaction_hash: transfer.transactionHash,
      network: "solana",
      occurred_at: transfer.blockTimestamp,
      event_type: "transfer",
      classification: internal ? "internal_transfer" : "unclassified",
      direction: transfer.direction,
      asset_address: transfer.tokenAddress,
      quantity: transfer.amount,
      confidence: internal ? 1 : 0,
      raw_data: transfer,
      evidence: {
        source: "coingecko",
        from: transfer.fromAddress,
        to: transfer.toAddress,
        ownershipBasis: internal
          ? "both_addresses_registered_in_workspace"
          : null,
      },
    };
  });
}

export async function processNextWalletImport(client?: SupabaseClient) {
  const db = client ?? (await import("./supabase/server")).createSupabaseServiceClient();
  const { data: jobs, error } = await db.rpc("claim_wallet_import");
  if (error) throw error;
  const job = jobs?.[0];
  if (!job) return { processed: false };
  let stage = "wallet lookup";
  try {
    const { data: wallet, error: walletError } = await db
      .from("wallets")
      .select("id,workspace_id,address,network,status")
      .eq("id", job.wallet_id)
      .eq("workspace_id", job.workspace_id)
      .single();
    if (walletError || !wallet || wallet.status !== "active")
      throw new Error("Wallet is unavailable or archived.");
    if (wallet.network !== "solana" || !isSolanaPublicKey(wallet.address))
      throw new Error(
        "Wallet network or address is not supported for imports.",
      );
    const balances: WalletBalance[] = [];
    stage = "balances";
    let balanceMore: boolean | null = true;
    let balancePage = 1;
    while (balancePage <= 5 && balanceMore !== false) {
      const result = await getWalletBalances(wallet.address, balancePage, 100);
      balances.push(...result.balances);
      balanceMore = result.hasMore;
      if (result.balances.length < 100 || result.hasMore === false) {
        balanceMore = false;
        break;
      }
      balancePage++;
    }
    const [tradesResult, transfersResult, pnlResult] = await Promise.allSettled(
      [
        getWalletTrades(wallet.address, null, 100),
        getWalletTransfers(wallet.address, null, 100),
        getProviderReportedWalletPnl(wallet.address, 1, 100),
      ],
    );
    const trades: WalletTrade[] =
      tradesResult.status === "fulfilled" ? tradesResult.value.data : [];
    const transfers =
      transfersResult.status === "fulfilled" ? transfersResult.value.data : [];
    const { data: owned, error: ownedError } = await db
      .from("wallets")
      .select("address")
      .eq("workspace_id", wallet.workspace_id);
    if (ownedError) throw ownedError;
    const events: Record<string, unknown>[] = reconstructTransfers(
      transfers,
      wallet,
      new Set((owned ?? []).map((item) => item.address)),
    );
    let nativeAvailable = false;
    try {
      const native = await getHeliusNativeActivity(
        wallet,
        new Set((owned ?? []).map((item) => item.address)),
      );
      if (native) {
        events.push(...native);
        nativeAvailable = true;
      }
    } catch {
      /* Preserve explicit native coverage when the optional indexer is unavailable. */
    }
    for (const trade of trades)
      events.push({
        workspace_id: wallet.workspace_id,
        wallet_id: wallet.id,
        source_id: trade.id,
        transaction_hash: trade.transactionHash,
        network: "solana",
        occurred_at: trade.blockTimestamp,
        event_type: "trade",
        classification: "trade",
        direction: "swap",
        asset_address: trade.fromTokenAddress,
        quantity: trade.fromTokenAmount,
        value_usd: trade.volumeUsd,
        confidence: 1,
        raw_data: trade,
        evidence: {
          source: "coingecko",
          method: "provider_trade",
          anomalous: trade.anomalous,
        },
      });
    if (events.length) {
      stage = "activity storage";
      const { error: eventError } = await db
        .from("financial_events")
        .upsert(events, {
          onConflict: "workspace_id,wallet_id,event_type,source_id",
          ignoreDuplicates: true,
        });
      if (eventError) throw eventError;
    }
    const observed = new Date().toISOString();
    const coverage = {
      balancesComplete: balanceMore === false,
      balancePages: balancePage,
      tradesAvailable: tradesResult.status === "fulfilled",
      transfersAvailable: transfersResult.status === "fulfilled",
      nextTradeCursor:
        tradesResult.status === "fulfilled"
          ? tradesResult.value.nextCursor
          : null,
      nextTransferCursor:
        transfersResult.status === "fulfilled"
          ? transfersResult.value.nextCursor
          : null,
      nativeSolTransfersIncluded: nativeAvailable,
      fullHistory: false,
    };
    const { error: snapshotError } = await db
      .from("wallet_snapshots")
      .upsert(
        {
          workspace_id: wallet.workspace_id,
          wallet_id: wallet.id,
          import_id: job.id,
          observed_at: observed,
          balances,
          provider_pnl:
            pnlResult.status === "fulfilled" ? pnlResult.value : null,
          coverage,
        },
        { onConflict: "import_id" },
      );
    if (snapshotError) { stage = "snapshot storage"; throw snapshotError; }
    const { error: finishError } = await db
      .from("ingestion_jobs")
      .update({ status: "complete", completed_at: observed, error: null })
      .eq("id", job.id);
    if (finishError) throw finishError;
    await db
      .from("api_usage")
      .insert({
        workspace_id: wallet.workspace_id,
        provider: "coingecko",
        capability: "wallet.import",
        request_count: balancePage + 3,
        metadata: { jobId: job.id, coverage },
      });
    return { processed: true, status: "complete", jobId: job.id };
  } catch (cause) {
    const code = typeof cause === "object" && cause !== null && "code" in cause ? String(cause.code).replace(/[^a-zA-Z0-9_]/g, "").slice(0, 30) : "provider_error";
    console.error("Wallet import failed", { stage, code });
    const status = job.attempts >= 5 ? "failed" : "queued";
    await db
      .from("ingestion_jobs")
      .update({
        status,
        error:
          `Import stopped during ${stage} (${code}). Retry the import after checking the data connection.`,
        available_at: new Date(
          Date.now() + 60_000 * 2 ** Math.min(job.attempts, 6),
        ).toISOString(),
        locked_at: null,
      })
      .eq("id", job.id);
    return { processed: true, status, jobId: job.id };
  }
}
