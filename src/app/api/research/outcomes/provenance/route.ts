import { NextResponse } from "next/server";
import { CoinGeckoError } from "@/lib/coingecko";
import {
  getWalletTransfers,
  type WalletPage,
  type WalletTransfer,
} from "@/lib/coingecko-wallet";
import {
  incomingTokenTransferEvidence,
  sharedSourceClusters,
  type ParticipantProvenanceResponse,
  type ParticipantTransferTrace,
  type TokenTransferEvidence,
} from "@/lib/participant-provenance";
import { isSolanaPublicKey } from "@/lib/solana";

export const runtime = "nodejs";

const maximumTargets = 10;
const maximumPagesPerAddress = 2;
const transferPageSize = 100;
const transferPageCacheSeconds = 60;

type TraceTarget = {
  address: string;
  firstObservedSellAt: string;
  missingTokenAmount: string;
};

type TransferScan = {
  evidence: TokenTransferEvidence[];
  pagesRead: number;
  moreHistoryAvailable: boolean;
  errorMessage: string | null;
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function parseTargets(value: unknown): TraceTarget[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > maximumTargets)
    return null;
  const targets: TraceTarget[] = [];
  const addresses = new Set<string>();
  for (const raw of value) {
    const target = record(raw);
    const address = target.address;
    const firstObservedSellAt = target.firstObservedSellAt;
    const missingTokenAmount = target.missingTokenAmount;
    if (
      typeof address !== "string" ||
      !isSolanaPublicKey(address) ||
      addresses.has(address) ||
      typeof firstObservedSellAt !== "string" ||
      !Number.isFinite(Date.parse(firstObservedSellAt)) ||
      typeof missingTokenAmount !== "string" ||
      missingTokenAmount.length > 200 ||
      !/^\d+(?:\.\d+)?$/.test(missingTokenAmount)
    )
      return null;
    addresses.add(address);
    targets.push({ address, firstObservedSellAt, missingTokenAmount });
  }
  return targets;
}

function providerErrorMessage(error: unknown): string {
  if (error instanceof CoinGeckoError && error.status === 429)
    return "CoinGecko rate-limited this transfer scan.";
  if (error instanceof CoinGeckoError && [401, 403].includes(error.status))
    return "Wallet transfer history requires an enabled CoinGecko plan.";
  return "CoinGecko could not provide transfer history for this address.";
}

async function scanIncomingTransfers(
  address: string,
  tokenAddress: string,
  before: string,
): Promise<TransferScan> {
  const evidence: TokenTransferEvidence[] = [];
  const seenEvidence = new Set<string>();
  const seenCursors = new Set<string>();
  let cursor: string | null = null;
  let pagesRead = 0;
  let moreHistoryAvailable = false;
  let errorMessage: string | null = null;

  while (pagesRead < maximumPagesPerAddress) {
    let page: WalletPage<WalletTransfer>;
    try {
      page = await getWalletTransfers(
        address,
        cursor,
        transferPageSize,
        transferPageCacheSeconds,
      );
    } catch (error) {
      moreHistoryAvailable = cursor !== null;
      errorMessage = providerErrorMessage(error);
      break;
    }
    pagesRead += 1;
    for (const transfer of incomingTokenTransferEvidence(
      page.data,
      address,
      tokenAddress,
      before,
    )) {
      const key = `${transfer.transactionHash}:${transfer.sourceAddress}:${transfer.destinationAddress}`;
      if (seenEvidence.has(key)) continue;
      seenEvidence.add(key);
      evidence.push(transfer);
    }

    if (!page.nextCursor) break;
    if (seenCursors.has(page.nextCursor)) {
      moreHistoryAvailable = true;
      break;
    }
    seenCursors.add(page.nextCursor);
    cursor = page.nextCursor;
    moreHistoryAvailable = pagesRead === maximumPagesPerAddress;
  }

  return { evidence, pagesRead, moreHistoryAvailable, errorMessage };
}

async function mapWithConcurrency<T, R>(
  values: readonly T[],
  concurrency: number,
  callback: (value: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(values.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, async () => {
      while (next < values.length) {
        const index = next;
        next += 1;
        results[index] = await callback(values[index]);
      }
    }),
  );
  return results;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The provenance request is invalid." }, { status: 400 });
  }

  const input = record(body);
  const tokenAddress = input.tokenAddress;
  const targets = parseTargets(input.targets);
  if (typeof tokenAddress !== "string" || !isSolanaPublicKey(tokenAddress) || !targets)
    return NextResponse.json(
      {
        error: `Provide a valid token and between 1 and ${maximumTargets} unique address targets.`,
      },
      { status: 400 },
    );

  try {
    const initialScans = await mapWithConcurrency(targets, 4, async (target) => {
      try {
        const scan = await scanIncomingTransfers(
          target.address,
          tokenAddress,
          target.firstObservedSellAt,
        );
        return { target, scan, errorMessage: null };
      } catch (error) {
        return {
          target,
          scan: null,
          errorMessage: providerErrorMessage(error),
        };
      }
    });

    const sourceCutoffs = new Map<string, number>();
    for (const result of initialScans) {
      if (!result.scan) continue;
      for (const transfer of result.scan.evidence) {
        const timestamp = Date.parse(transfer.occurredAt);
        sourceCutoffs.set(
          transfer.sourceAddress,
          Math.max(sourceCutoffs.get(transfer.sourceAddress) ?? 0, timestamp),
        );
      }
    }
    const sourceAddresses = [...sourceCutoffs.keys()].slice(0, maximumTargets);
    const upstreamScans = await mapWithConcurrency(
      sourceAddresses,
      4,
      async (address) => {
        try {
          const scan = await scanIncomingTransfers(
            address,
            tokenAddress,
            new Date(sourceCutoffs.get(address)!).toISOString(),
          );
          return { address, scan, errorMessage: scan.errorMessage };
        } catch (error) {
          return {
            address,
            scan: null,
            errorMessage: providerErrorMessage(error),
          };
        }
      },
    );
    const upstreamByAddress = new Map(
      upstreamScans.map((result) => [result.address, result]),
    );

    const results: ParticipantTransferTrace[] = initialScans.map(
      ({ target, scan, errorMessage }) => {
        const directTransfers = scan?.evidence ?? [];
        const directError = errorMessage ?? scan?.errorMessage ?? null;
        const upstreamResults = [
          ...new Set(directTransfers.map((transfer) => transfer.sourceAddress)),
        ]
          .map((address) => upstreamByAddress.get(address))
          .filter((result) => result !== undefined);
        const upstreamTransfers = [
          ...new Map(
            directTransfers.flatMap((direct) =>
              (upstreamByAddress.get(direct.sourceAddress)?.scan?.evidence ?? [])
                .filter(
                  (upstream) =>
                    upstream.destinationAddress === direct.sourceAddress &&
                    Date.parse(upstream.occurredAt) <
                      Date.parse(direct.occurredAt),
                )
                .map((upstream) => [
                  `${upstream.transactionHash}:${upstream.sourceAddress}:${upstream.destinationAddress}`,
                  upstream,
                ]),
            ),
          ).values(),
        ].sort(
          (left, right) =>
            Date.parse(right.occurredAt) - Date.parse(left.occurredAt),
        );
        const upstreamFailure = upstreamResults.find(
          (result) => result.errorMessage !== null,
        );
        return {
          address: target.address,
          firstObservedSellAt: target.firstObservedSellAt,
          missingTokenAmount: target.missingTokenAmount,
          status: directError && directTransfers.length === 0
            ? "provider_error"
            : directTransfers.length
              ? "traced"
              : "no_matching_transfer",
          errorMessage: directError ?? upstreamFailure?.errorMessage ?? null,
          directTransfers,
          upstreamTransfers,
          directPagesRead: scan?.pagesRead ?? 0,
          upstreamPagesRead: upstreamResults.reduce(
            (total, result) => total + (result.scan?.pagesRead ?? 0),
            0,
          ),
          moreDirectHistoryAvailable: scan?.moreHistoryAvailable ?? false,
          moreUpstreamHistoryAvailable: upstreamResults.some(
            (result) => result.scan?.moreHistoryAvailable ?? false,
          ),
        };
      },
    );
    const transferPagesRead = initialScans.reduce(
      (total, result) => total + (result.scan?.pagesRead ?? 0),
      0,
    );
    const upstreamTransferPagesRead = upstreamScans.reduce(
      (total, result) => total + (result.scan?.pagesRead ?? 0),
      0,
    );
    const response: ParticipantProvenanceResponse = {
      source: "CoinGecko Onchain",
      tokenAddress,
      results,
      sharedSourceClusters: sharedSourceClusters(results),
      coverage: {
        targetsScanned: targets.length,
        transferPagesRead,
        upstreamAddressesDiscovered: sourceCutoffs.size,
        upstreamAddressesScanned: sourceAddresses.length,
        upstreamTransferPagesRead,
        upstreamScanFailures: upstreamScans.filter(
          (result) => result.errorMessage !== null,
        ).length,
        targetsWithMoreHistory: results.filter(
          (result) =>
            result.moreDirectHistoryAvailable ||
            result.moreUpstreamHistoryAvailable,
        ).length,
      },
    };
    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "Participant provenance scan failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return NextResponse.json(
      { error: "Token transfer provenance is temporarily unavailable." },
      { status: 503 },
    );
  }
}
