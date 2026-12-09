import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWorkspaceIntelligence } from "../src/lib/moneta-intelligence";

function database(history: unknown[], failure = false) {
  const balances = [
    { network: "solana", tokenAddress: "one", symbol: "SAME", valueUsd: "100", balance: "1" },
    { network: "solana", tokenAddress: "two", symbol: "SAME", valueUsd: "100", balance: "1" },
  ];
  const tables: Record<string, unknown> = {
    workspaces: { id: "workspace", name: "Test", base_currency: "USD" },
    wallets: [{ id: "wallet", status: "active", label: "Wallet" }],
    latest_wallet_snapshots: [{ id: "current", wallet_id: "wallet", observed_at: new Date().toISOString(), balances, coverage: { balancesComplete: true } }],
    financial_events: [], wallet_snapshots: history, wallet_labels: [],
  };
  return { from(table: string) {
    const result = { data: tables[table], error: failure && table === "wallet_labels" ? { message: "failure" } : null };
    const query = { select() { return query; }, eq() { return query; }, order() { return query; }, limit() { return Promise.resolve(result); }, single() { return Promise.resolve(result); }, then(resolve: (value: typeof result) => unknown) { return Promise.resolve(result).then(resolve); } };
    return query;
  } } as unknown as SupabaseClient;
}

test("same-symbol assets remain distinct and missing history produces no fabricated change", async () => {
  const result = await getWorkspaceIntelligence(database([]), "workspace");
  assert.equal(result.exposure.length, 2);
  assert.equal(result.briefing.changeValueUsd, null);
});

test("zero opening balance remains a valid historical comparison", async () => {
  const result = await getWorkspaceIntelligence(database([{ wallet_id: "wallet", observed_at: "2026-01-01T00:00:00Z", balances: [], coverage: { balancesComplete: true } }]), "workspace");
  assert.equal(result.briefing.openingValueUsd, 0);
  assert.equal(result.briefing.changeValueUsd, 200);
});

test("retrieval failure is not reported as an empty successful intelligence result", async () => {
  await assert.rejects(getWorkspaceIntelligence(database([], true), "workspace"));
});
