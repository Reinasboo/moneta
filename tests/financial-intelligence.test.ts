import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateRealizedPnlFIFO,
  createEventIdempotencyKey,
  findTransferCandidates,
  operatingFlowTreatment,
  valueQuantity,
} from "../src/lib/financial-intelligence";

const valuationTime = "2026-12-09T10:00:00.000Z";
const quote = {
  assetId: "coingecko:solana",
  price: "123.45",
  currency: "USD",
  source: "coingecko",
  observedAt: "2026-12-09T09:59:00.000Z",
  confidence: 0.9,
};

test("valuations multiply decimal strings exactly and preserve provenance", () => {
  const result = valueQuantity(
    "coingecko:solana",
    "0.1",
    { ...quote, price: "123.45" },
    "usd",
    valuationTime,
  );

  assert.equal(result.status, "valued");
  if (result.status !== "valued") return;
  assert.equal(result.value, "12.345");
  assert.equal(result.currency, "USD");
  assert.equal(result.valuationTimestamp, valuationTime);
  assert.equal(result.priceObservedAt, quote.observedAt);
  assert.equal(result.priceSource, "coingecko");
  assert.equal(result.confidence, 0.9);
});

test("missing and future-dated prices remain explicitly unavailable", () => {
  const missing = valueQuantity(
    "coingecko:solana",
    "1",
    null,
    "USD",
    valuationTime,
  );
  const future = valueQuantity(
    "coingecko:solana",
    "1",
    { ...quote, observedAt: "2026-12-09T10:01:00.000Z" },
    "USD",
    valuationTime,
  );

  assert.equal(missing.status, "unavailable");
  assert.equal(missing.reason, "missing_price");
  assert.equal(future.status, "unavailable");
  assert.equal(future.reason, "price_after_valuation_timestamp");
});

test("currency mismatches do not silently convert prices", () => {
  const result = valueQuantity(
    "coingecko:solana",
    "1",
    quote,
    "EUR",
    valuationTime,
  );

  assert.equal(result.status, "unavailable");
  assert.equal(result.reason, "currency_mismatch");
});

test("internal transfers are excluded and unknown events require review", () => {
  assert.equal(operatingFlowTreatment("internal_transfer"), "exclude");
  assert.equal(operatingFlowTreatment("unclassified"), "review_required");
  assert.equal(operatingFlowTreatment("income"), "include");
  assert.equal(operatingFlowTreatment("expense"), "include");
});

test("idempotency keys preserve case-sensitive transaction hashes", () => {
  assert.equal(
    createEventIdempotencyKey("Solana", "AbC123", 2),
    '["solana","AbC123",2]',
  );
  assert.equal(createEventIdempotencyKey("solana", "", 0), null);
});

test("transfer candidates require matching evidence and remain suggestions", () => {
  const movements = [
    {
      eventId: "out-1",
      workspaceId: "workspace-1",
      walletId: "wallet-a",
      network: "Solana",
      assetId: "mint-usdc",
      quantity: "10.000",
      direction: "out" as const,
      occurredAt: "2026-12-09T09:00:00.000Z",
    },
    {
      eventId: "in-1",
      workspaceId: "workspace-1",
      walletId: "wallet-b",
      network: "solana",
      assetId: "mint-usdc",
      quantity: "10",
      direction: "in" as const,
      occurredAt: "2026-12-09T09:01:00.000Z",
    },
    {
      eventId: "in-other-workspace",
      workspaceId: "workspace-2",
      walletId: "wallet-c",
      network: "solana",
      assetId: "mint-usdc",
      quantity: "10",
      direction: "in" as const,
      occurredAt: "2026-12-09T09:01:00.000Z",
    },
  ];

  const candidates = findTransferCandidates(movements, 5 * 60 * 1000);
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].outgoingEventId, "out-1");
  assert.equal(candidates[0].incomingEventId, "in-1");
  assert.equal(candidates[0].status, "suggested");
});

test("FIFO realized PnL consumes oldest lots and accounts for disposal fees", () => {
  const results = calculateRealizedPnlFIFO([
    {
      kind: "acquisition",
      eventId: "buy-1",
      assetId: "solana:sol",
      quantity: "2",
      totalCost: "100",
      currency: "USD",
      occurredAt: "2026-12-09T09:00:00Z",
      sequence: 0,
    },
    {
      kind: "acquisition",
      eventId: "buy-2",
      assetId: "solana:sol",
      quantity: "1",
      totalCost: "90",
      currency: "USD",
      occurredAt: "2026-12-09T09:30:00Z",
      sequence: 0,
    },
    {
      kind: "disposal",
      eventId: "sell-1",
      assetId: "solana:sol",
      quantity: "2.5",
      totalProceeds: "200",
      fees: "2",
      currency: "USD",
      occurredAt: "2026-12-09T10:00:00Z",
      sequence: 0,
    },
    {
      kind: "disposal",
      eventId: "sell-2",
      assetId: "solana:sol",
      quantity: "1",
      totalProceeds: "100",
      fees: "0.5",
      currency: "USD",
      occurredAt: "2026-12-09T11:00:00Z",
      sequence: 0,
    },
  ]);

  assert.equal(results.length, 2);
  assert.equal(results[0].method, "fifo");
  assert.equal(results[0].costBasis, "145");
  assert.equal(results[0].netProceeds, "198");
  assert.equal(results[0].realizedPnl, "53");
  assert.deepEqual(
    results[0].matches.map((match) => [
      match.acquisitionEventId,
      match.quantity,
    ]),
    [
      ["buy-1", "2"],
      ["buy-2", "0.5"],
    ],
  );
  assert.equal(results[1].costBasis, "45");
  assert.equal(results[1].unmatchedQuantity, "0.5");
  assert.equal(results[1].status, "insufficient_basis");
});

test("FIFO never uses a lot acquired after a disposal", () => {
  const results = calculateRealizedPnlFIFO([
    {
      kind: "disposal",
      eventId: "sell-before-buy",
      assetId: "solana:sol",
      quantity: "1",
      totalProceeds: "10",
      currency: "USD",
      occurredAt: "2026-12-09T09:00:00Z",
      sequence: 0,
    },
    {
      kind: "acquisition",
      eventId: "buy-later",
      assetId: "solana:sol",
      quantity: "1",
      totalCost: "5",
      currency: "USD",
      occurredAt: "2026-12-09T10:00:00Z",
      sequence: 0,
    },
  ]);

  assert.equal(results[0].status, "insufficient_basis");
  assert.equal(results[0].matchedQuantity, "0");
  assert.equal(results[0].unmatchedQuantity, "1");
  assert.equal(results[0].realizedPnl, "0");
});
