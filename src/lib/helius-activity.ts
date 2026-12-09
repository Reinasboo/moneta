import { isSolanaPublicKey } from "./solana";
import { multiplyDecimalStrings } from "./financial-intelligence";
type Wallet = { id: string; workspace_id: string; address: string };
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
export function normalizeHeliusActivity(
  payload: unknown,
  wallet: Wallet,
  owned: Set<string>,
) {
  if (!Array.isArray(payload))
    throw new Error("Invalid Helius activity response.");
  const events: Array<Record<string, unknown>> = [];
  for (const item of payload) {
    const tx = record(item);
    if (
      typeof tx.signature !== "string" ||
      !Number.isSafeInteger(tx.timestamp) ||
      Number(tx.timestamp) <= 0
    )
      throw new Error("Invalid transaction reference.");
    const occurredAt = new Date(Number(tx.timestamp) * 1000).toISOString();
    const base = {
      workspace_id: wallet.workspace_id,
      wallet_id: wallet.id,
      transaction_hash: tx.signature,
      network: "solana",
      occurred_at: occurredAt,
      asset_address: "native:SOL",
      value_usd: null,
    };
    if (
      tx.feePayer === wallet.address &&
      Number.isSafeInteger(tx.fee) &&
      Number(tx.fee) > 0
    )
      events.push({
        ...base,
        source_id: `${tx.signature}:fee`,
        event_type: "network_fee",
        classification: "fee",
        direction: "out",
        quantity: multiplyDecimalStrings(String(tx.fee), "0.000000001"),
        confidence: 1,
        raw_data: { lamports: tx.fee, feePayer: tx.feePayer },
        evidence: {
          source: "helius",
          cluster: "mainnet-beta",
          failed:
            tx.transactionError !== null && tx.transactionError !== undefined,
        },
      });
    if (tx.transactionError !== null && tx.transactionError !== undefined)
      continue;
    if (!Array.isArray(tx.nativeTransfers)) continue;
    tx.nativeTransfers.forEach((item, index) => {
      const movement = record(item);
      if (
        typeof movement.fromUserAccount !== "string" ||
        typeof movement.toUserAccount !== "string" ||
        !Number.isSafeInteger(movement.amount) ||
        Number(movement.amount) <= 0
      )
        return;
      if (
        movement.fromUserAccount !== wallet.address &&
        movement.toUserAccount !== wallet.address
      )
        return;
      const internal =
        owned.has(movement.fromUserAccount) &&
        owned.has(movement.toUserAccount);
      events.push({
        ...base,
        source_id: `${tx.signature}:native:${index}`,
        event_type: "native_transfer",
        classification: internal ? "internal_transfer" : "unclassified",
        direction: movement.toUserAccount === wallet.address ? "in" : "out",
        quantity: multiplyDecimalStrings(
          String(movement.amount),
          "0.000000001",
        ),
        confidence: internal ? 1 : 0,
        raw_data: movement,
        evidence: {
          source: "helius",
          cluster: "mainnet-beta",
          from: movement.fromUserAccount,
          to: movement.toUserAccount,
          ownershipBasis: internal
            ? "both_addresses_registered_in_workspace"
            : null,
        },
      });
    });
  }
  return events;
}
export async function getHeliusNativeActivity(
  wallet: Wallet,
  owned: Set<string>,
) {
  if (!isSolanaPublicKey(wallet.address))
    throw new Error("Invalid Solana address.");
  const key = process.env.HELIUS_API_KEY?.trim();
  if (!key) return null;
  const url = new URL(
    `https://api-mainnet.helius-rpc.com/v0/addresses/${wallet.address}/transactions`,
  );
  url.searchParams.set("api-key", key);
  url.searchParams.set("limit", "100");
  url.searchParams.set("commitment", "finalized");
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new Error("Native Solana activity is temporarily unavailable.");
  return normalizeHeliusActivity(await response.json(), wallet, owned);
}
