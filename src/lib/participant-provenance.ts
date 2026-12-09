import { sumDecimalStrings } from "./financial-intelligence";
import type { WalletTransfer } from "./coingecko-wallet";
import { isSolanaPublicKey } from "./solana";

export type TokenTransferEvidence = {
  sourceAddress: string;
  destinationAddress: string;
  tokenAddress: string;
  amount: string | null;
  occurredAt: string;
  transactionHash: string;
  blockNumber: number | null;
};

export type ParticipantTransferTrace = {
  address: string;
  firstObservedSellAt: string;
  missingTokenAmount: string;
  status: "traced" | "no_matching_transfer" | "provider_error";
  errorMessage: string | null;
  directTransfers: TokenTransferEvidence[];
  upstreamTransfers: TokenTransferEvidence[];
  directPagesRead: number;
  upstreamPagesRead: number;
  moreDirectHistoryAvailable: boolean;
  moreUpstreamHistoryAvailable: boolean;
};

export type SharedSourceCluster = {
  sourceAddress: string;
  hop: 1 | 2;
  participantAddresses: string[];
  intermediateAddresses: string[];
  transferCount: number;
  knownTokenAmount: string;
  unknownAmountCount: number;
  transactionHashes: string[];
};

export type ParticipantProvenanceResponse = {
  source: "CoinGecko Onchain";
  tokenAddress: string;
  results: ParticipantTransferTrace[];
  sharedSourceClusters: SharedSourceCluster[];
  coverage: {
    targetsScanned: number;
    transferPagesRead: number;
    upstreamAddressesDiscovered: number;
    upstreamAddressesScanned: number;
    upstreamTransferPagesRead: number;
    upstreamScanFailures: number;
    targetsWithMoreHistory: number;
  };
};

function amountFromRaw(amountRaw: string, decimals: number | null): string | null {
  if (!/^\d+$/.test(amountRaw) || decimals === null || decimals > 100)
    return null;
  const digits = BigInt(amountRaw).toString().padStart(decimals + 1, "0");
  if (decimals === 0) return digits;
  const whole = digits.slice(0, -decimals) || "0";
  const fraction = digits.slice(-decimals).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

export function incomingTokenTransferEvidence(
  transfers: readonly WalletTransfer[],
  address: string,
  tokenAddress: string,
  before: string,
): TokenTransferEvidence[] {
  const cutoff = Date.parse(before);
  if (!Number.isFinite(cutoff)) return [];

  return transfers
    .filter(
      (transfer) =>
        transfer.direction === "in" &&
        transfer.tokenAddress === tokenAddress &&
        transfer.toAddress === address &&
        transfer.fromAddress !== address &&
        isSolanaPublicKey(transfer.fromAddress) &&
        Date.parse(transfer.blockTimestamp) < cutoff,
    )
    .map((transfer) => ({
      sourceAddress: transfer.fromAddress,
      destinationAddress: transfer.toAddress,
      tokenAddress: transfer.tokenAddress,
      amount:
        transfer.amount ?? amountFromRaw(transfer.amountRaw, transfer.decimals),
      occurredAt: new Date(transfer.blockTimestamp).toISOString(),
      transactionHash: transfer.transactionHash,
      blockNumber: transfer.blockNumber,
    }))
    .sort(
      (left, right) =>
        Date.parse(right.occurredAt) - Date.parse(left.occurredAt) ||
        left.transactionHash.localeCompare(right.transactionHash),
    );
}

export function sharedSourceClusters(
  traces: readonly ParticipantTransferTrace[],
): SharedSourceCluster[] {
  type ClusterEvidence = {
    participants: Set<string>;
    intermediates: Set<string>;
    transfers: TokenTransferEvidence[];
    transferKeys: Set<string>;
  };
  const clusters = new Map<string, ClusterEvidence>();
  const add = (
    sourceAddress: string,
    participantAddress: string,
    intermediateAddress: string,
    transfer: TokenTransferEvidence,
  ) => {
    const key = `${sourceAddress}:${intermediateAddress ? "2" : "1"}`;
    const evidence = clusters.get(key) ?? {
      participants: new Set<string>(),
      intermediates: new Set<string>(),
      transfers: [],
      transferKeys: new Set<string>(),
    };
    evidence.participants.add(participantAddress);
    if (intermediateAddress) evidence.intermediates.add(intermediateAddress);
    const transferKey = `${transfer.transactionHash}:${transfer.sourceAddress}:${transfer.destinationAddress}`;
    if (!evidence.transferKeys.has(transferKey)) {
      evidence.transferKeys.add(transferKey);
      evidence.transfers.push(transfer);
    }
    clusters.set(key, evidence);
  };

  for (const trace of traces) {
    for (const transfer of trace.directTransfers) {
      add(transfer.sourceAddress, trace.address, "", transfer);
    }
    for (const upstream of trace.upstreamTransfers) {
      for (const direct of trace.directTransfers) {
        if (
          direct.sourceAddress === upstream.destinationAddress &&
          Date.parse(upstream.occurredAt) < Date.parse(direct.occurredAt)
        )
          add(
            upstream.sourceAddress,
            trace.address,
            upstream.destinationAddress,
            upstream,
          );
      }
    }
  }

  return [...clusters.entries()]
    .flatMap(([key, evidence]) => {
      if (evidence.participants.size < 2) return [];
      const amounts = evidence.transfers.flatMap((transfer) =>
        transfer.amount === null ? [] : [transfer.amount],
      );
      return [
        {
          sourceAddress: key.slice(0, key.lastIndexOf(":")),
          hop: key.endsWith(":2") ? (2 as const) : (1 as const),
          participantAddresses: [...evidence.participants].sort(),
          intermediateAddresses: [...evidence.intermediates].sort(),
          transferCount: evidence.transfers.length,
          knownTokenAmount: sumDecimalStrings(amounts) ?? "0",
          unknownAmountCount: evidence.transfers.length - amounts.length,
          transactionHashes: [
            ...new Set(evidence.transfers.map((transfer) => transfer.transactionHash)),
          ].sort(),
        },
      ];
    })
    .sort(
      (left, right) =>
        right.participantAddresses.length - left.participantAddresses.length ||
        left.hop - right.hop ||
        left.sourceAddress.localeCompare(right.sourceAddress),
    );
}
