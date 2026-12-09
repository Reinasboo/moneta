import assert from "node:assert/strict";
import test from "node:test";
import type { WalletTransfer } from "../src/lib/coingecko-wallet";
import {
  incomingTokenTransferEvidence,
  sharedSourceClusters,
  type ParticipantTransferTrace,
  type TokenTransferEvidence,
} from "../src/lib/participant-provenance";

const address = (last: string) => `${"1".repeat(31)}${last}`;
const tokenAddress = address("3");
const targetOne = address("4");
const targetTwo = address("5");
const sourceOne = address("6");
const sourceTwo = address("7");
const commonSource = address("8");

function transfer(
  id: string,
  overrides: Partial<WalletTransfer> = {},
): WalletTransfer {
  return {
    id,
    blockNumber: 10,
    blockTimestamp: "2026-12-09T10:00:00.000Z",
    transactionHash: `signature-${id}`,
    direction: "in",
    tokenAddress,
    amountRaw: "1250000",
    amount: null,
    fromAddress: sourceOne,
    toAddress: targetOne,
    name: "Token",
    symbol: "TOK",
    decimals: 6,
    ...overrides,
  };
}

function evidence(
  sourceAddress: string,
  destinationAddress: string,
  occurredAt: string,
  transactionHash: string,
): TokenTransferEvidence {
  return {
    sourceAddress,
    destinationAddress,
    tokenAddress,
    amount: "1.25",
    occurredAt,
    transactionHash,
    blockNumber: 10,
  };
}

function trace(
  address: string,
  directTransfers: TokenTransferEvidence[],
  upstreamTransfers: TokenTransferEvidence[] = [],
): ParticipantTransferTrace {
  return {
    address,
    firstObservedSellAt: "2026-12-09T12:00:00.000Z",
    missingTokenAmount: "2",
    status: "traced",
    errorMessage: null,
    directTransfers,
    upstreamTransfers,
    directPagesRead: 1,
    upstreamPagesRead: 1,
    moreDirectHistoryAvailable: false,
    moreUpstreamHistoryAvailable: false,
  };
}

test("incoming token transfer decoding applies mint, direction, recipient, and time filters", () => {
  const found = incomingTokenTransferEvidence(
    [
      transfer("match"),
      transfer("outgoing", { direction: "out" }),
      transfer("other-mint", { tokenAddress: address("9") }),
      transfer("other-recipient", { toAddress: targetTwo }),
      transfer("after-cutoff", {
        blockTimestamp: "2026-12-09T12:00:01.000Z",
      }),
      transfer("same-time", {
        blockTimestamp: "2026-12-09T12:00:00.000Z",
      }),
      transfer("self", { fromAddress: targetOne }),
      transfer("invalid-source", { fromAddress: "not-an-address" }),
    ],
    targetOne,
    tokenAddress,
    "2026-12-09T12:00:00.000Z",
  );

  assert.equal(found.length, 1);
  assert.equal(found[0].sourceAddress, sourceOne);
  assert.equal(found[0].amount, "1.25");
  assert.equal(found[0].transactionHash, "signature-match");
});

test("shared direct and upstream sources are grouped as candidate links", () => {
  const firstDirect = evidence(
    sourceOne,
    targetOne,
    "2026-12-09T10:00:00.000Z",
    "direct-one",
  );
  const secondDirect = evidence(
    sourceTwo,
    targetTwo,
    "2026-12-09T10:01:00.000Z",
    "direct-two",
  );
  const firstUpstream = evidence(
    commonSource,
    sourceOne,
    "2026-12-09T09:00:00.000Z",
    "upstream-one",
  );
  const secondUpstream = evidence(
    commonSource,
    sourceTwo,
    "2026-12-09T09:01:00.000Z",
    "upstream-two",
  );
  const lateUpstream = evidence(
    commonSource,
    sourceOne,
    "2026-12-09T10:00:30.000Z",
    "upstream-after-forward",
  );
  const clusters = sharedSourceClusters([
    trace(targetOne, [firstDirect], [firstUpstream, lateUpstream]),
    trace(targetTwo, [secondDirect], [secondUpstream]),
  ]);

  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].sourceAddress, commonSource);
  assert.equal(clusters[0].hop, 2);
  assert.equal(clusters[0].participantAddresses.length, 2);
  assert.deepEqual(clusters[0].intermediateAddresses, [sourceOne, sourceTwo].sort());
  assert.equal(clusters[0].knownTokenAmount, "2.5");
  assert.equal(clusters[0].transactionHashes.length, 2);
});
