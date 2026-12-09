import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateOutcomeSnapshot,
  participantOutcomeDatasetFromProvider,
  participantOutcomeTokenAddress,
  sameSlotEntryBursts,
} from "../src/lib/participant-outcomes";

const address = (last: string) => `${"1".repeat(31)}${last}`;
const poolAddress = address("2");
const secondPoolAddress = address("7");
const tokenAddress = address("3");
const quoteAddress = address("4");
const buyerAddress = address("5");
const unknownSellerAddress = address("6");

function trade(
  id: string,
  trader: string,
  timestamp: string,
  direction: "buy" | "sell",
  quantity: string,
  valueUsd: string,
  pool = poolAddress,
  signature = `signature-${id}`,
  blockNumber?: number | string,
) {
  return {
    id: `solana_${signature}`,
    type: "trade",
    attributes: {
      pool_address: pool,
      tx_hash: signature,
      tx_from_address: trader,
      block_timestamp: timestamp,
      block_number: blockNumber,
      from_token_address: direction === "buy" ? quoteAddress : tokenAddress,
      from_token_amount: direction === "buy" ? valueUsd : quantity,
      to_token_address: direction === "buy" ? tokenAddress : quoteAddress,
      to_token_amount: direction === "buy" ? quantity : valueUsd,
      volume_in_usd: valueUsd,
    },
  };
}

function candle(start: string, open: string, close: string) {
  return [
    Date.parse(start) / 1000,
    open,
    close,
    open,
    close,
    100,
  ];
}

function datasetFrom(
  trades: unknown[],
  candles = [candle("2026-12-09T09:00:00.000Z", "10", "10")],
  maxTradeRecords?: number,
) {
  const poolPayload = {
    data: {
      attributes: {
        name: "TOKEN / USD",
        base_token_price_usd: "20",
        last_trade_timestamp: "2026-12-09T11:00:00.000Z",
      },
      relationships: {
        base_token: { data: { id: `solana_${tokenAddress}` } },
      },
    },
  };
  return participantOutcomeDatasetFromProvider(
    poolAddress,
    poolPayload,
    { data: trades },
    "2026-12-09T12:00:00.000Z",
    { data: { attributes: { ohlcv_list: candles } } },
    "available",
    maxTradeRecords,
  );
}

test("anomalous and future trades are excluded", () => {
  const row = trade("anomaly", buyerAddress, "2026-12-09T10:00:00Z", "buy", "10", "100");
  const dataset = datasetFrom([
    { ...row, attributes: { ...row.attributes, is_anomalous: true } },
    trade("future", buyerAddress, "2026-12-10T10:00:00Z", "buy", "10", "100"),
  ]);
  assert.equal(dataset.events.length, 0);
  assert.equal(dataset.coverage.invalidRecords, 2);
});

test("conflicting candles are excluded regardless of provider order", () => {
  const trades = [trade("buy", buyerAddress, "2026-12-09T11:00:00Z", "buy", "10", "100")];
  const candles = [candle("2026-12-09T09:00:00Z", "10", "12"), candle("2026-12-09T09:00:00Z", "10", "30")];
  for (const rows of [candles, [...candles].reverse()]) {
    const dataset = datasetFrom(trades, rows);
    assert.equal(dataset.candles.length, 0);
    assert.equal(dataset.priceEvent, null);
    assert.equal(dataset.coverage.invalidCandleRecords, 2);
  }
});

test("token-wide sample calculates FIFO outcomes against time-safe marks", () => {
  const dataset = datasetFrom([
    trade(
      "buy-1",
      buyerAddress,
      "2026-12-09T10:00:00.000Z",
      "buy",
      "10",
      "100",
    ),
    trade(
      "sell-1",
      buyerAddress,
      "2026-12-09T11:00:00.000Z",
      "sell",
      "4",
      "60",
    ),
  ]);
  const snapshot = calculateOutcomeSnapshot(dataset);
  const buyer = snapshot.participants[0];

  assert.equal(dataset.events.length, 2);
  assert.equal(buyer.matchedRealizedPnlUsd, "20");
  assert.equal(buyer.openTokenAmount, "6");
  assert.equal(buyer.openCostBasisUsd, "60");
  assert.equal(buyer.markValueUsd, "120");
  assert.equal(buyer.unrealizedPnlUsd, "60");
  assert.equal(buyer.outcomeUsd, "80");
  assert.equal(buyer.status, "holding");
  assert.equal(buyer.matchedDisposalCount, 1);
  assert.equal(snapshot.markSource, "selected_pool");

  const atFirstBuy = calculateOutcomeSnapshot(dataset, 1);
  assert.equal(atFirstBuy.markPriceUsd, "10");
  assert.equal(atFirstBuy.markSource, "token_hourly");
  assert.equal(atFirstBuy.participants[0].outcomeUsd, "0");
});

test("same-slot entry bursts require first observed buys from distinct addresses", () => {
  const lateAddress = address("8");
  const dataset = datasetFrom([
    trade("one", buyerAddress, "2026-12-09T10:00:00.000Z", "buy", "1", "10", poolAddress, "one", 77),
    trade("two", unknownSellerAddress, "2026-12-09T10:00:01.000Z", "buy", "2", "20", poolAddress, "two", "77"),
    trade("three", quoteAddress, "2026-12-09T10:00:02.000Z", "buy", "3", "30", poolAddress, "three", 77),
    trade("earlier", lateAddress, "2026-12-09T09:00:00.000Z", "buy", "1", "8", poolAddress, "earlier", 76),
    trade("not-first", lateAddress, "2026-12-09T10:00:03.000Z", "buy", "1", "12", poolAddress, "not-first", 77),
  ]);
  const bursts = sameSlotEntryBursts(dataset);

  assert.equal(dataset.coverage.recordsWithBlockNumber, 5);
  assert.equal(bursts.length, 1);
  assert.equal(bursts[0].blockNumber, 77);
  assert.deepEqual(bursts[0].participantAddresses, [
    buyerAddress,
    unknownSellerAddress,
    quoteAddress,
  ].sort());
  assert.equal(bursts[0].transactionHashes.length, 3);
  assert.equal(bursts[0].reportedBuyVolumeUsd, "60");
});

test("duplicate trade rows do not inflate activity when slot metadata differs", () => {
  const withoutSlot = trade(
    "same",
    buyerAddress,
    "2026-12-09T10:00:00.000Z",
    "buy",
    "1",
    "10",
    poolAddress,
    "same-signature",
  );
  const withSlot = trade(
    "same-with-slot",
    buyerAddress,
    "2026-12-09T10:00:00.000Z",
    "buy",
    "1",
    "10",
    poolAddress,
    "same-signature",
    77,
  );
  const dataset = datasetFrom([withoutSlot, withSlot]);

  assert.equal(dataset.coverage.duplicateRecords, 1);
  assert.equal(dataset.events.length, 1);
  assert.equal(dataset.events[0].tokenAmount, "1");
  assert.equal(dataset.events[0].blockNumber, 77);
});

test("sales without an observed acquisition remain unknown-basis", () => {
  const snapshot = calculateOutcomeSnapshot(
    datasetFrom([
      trade(
        "sell-unknown",
        unknownSellerAddress,
        "2026-12-09T10:00:00.000Z",
        "sell",
        "5",
        "75",
      ),
      trade(
        "buy-later",
        unknownSellerAddress,
        "2026-12-09T11:00:00.000Z",
        "buy",
        "5",
        "100",
      ),
    ]),
  );
  const seller = snapshot.participants[0];

  assert.equal(seller.status, "basis_unknown");
  assert.equal(seller.matchedDisposalCount, 0);
  assert.equal(seller.unknownBasisTokenAmount, "5");
  assert.equal(seller.outcomeUsd, null);
  assert.equal(snapshot.cohorts[0].knownOutcomeCount, 0);
  assert.equal(snapshot.cohorts[0].reportedBuyVolumeUsd, "100");
  assert.equal(snapshot.cohorts[0].reportedSellVolumeUsd, "75");
});

test("multi-pool fills in one transaction are combined without double counting", () => {
  const signature = "same-transaction";
  const dataset = datasetFrom([
    trade(
      "fill-a",
      buyerAddress,
      "2026-12-09T10:00:00.000Z",
      "buy",
      "2",
      "20",
      poolAddress,
      signature,
    ),
    trade(
      "fill-b",
      buyerAddress,
      "2026-12-09T10:00:00.000Z",
      "buy",
      "3",
      "45",
      secondPoolAddress,
      signature,
    ),
  ]);

  assert.equal(dataset.events.length, 1);
  assert.equal(dataset.events[0].tokenAmount, "5");
  assert.equal(dataset.events[0].valueUsd, "65");
  assert.deepEqual(dataset.events[0].poolAddresses, [
    poolAddress,
    secondPoolAddress,
  ]);
  assert.equal(dataset.coverage.poolCount, 2);
});

test("duplicate rows, mixed-route transactions, and same-second opposing flows are excluded", () => {
  const duplicate = trade(
    "buy-duplicate",
    buyerAddress,
    "2026-12-09T10:00:00.000Z",
    "buy",
    "1",
    "10",
  );
  const mixedSignature = "ambiguous-route";
  const ambiguousRoute = [
    trade(
      "route-buy",
      buyerAddress,
      "2026-12-09T10:01:00.000Z",
      "buy",
      "1",
      "10",
      poolAddress,
      mixedSignature,
    ),
    trade(
      "route-sell",
      buyerAddress,
      "2026-12-09T10:01:00.000Z",
      "sell",
      "1",
      "12",
      secondPoolAddress,
      mixedSignature,
    ),
  ];
  const sameSecond = [
    trade(
      "buy-at-second",
      unknownSellerAddress,
      "2026-12-09T10:02:00.000Z",
      "buy",
      "1",
      "10",
    ),
    trade(
      "sell-at-second",
      unknownSellerAddress,
      "2026-12-09T10:02:00.000Z",
      "sell",
      "1",
      "12",
    ),
  ];
  const conflictingDuplicate = [
    trade(
      "conflict-a",
      quoteAddress,
      "2026-12-09T10:03:00.000Z",
      "buy",
      "1",
      "10",
      poolAddress,
      "conflicting-duplicate",
    ),
    trade(
      "conflict-b",
      quoteAddress,
      "2026-12-09T10:03:00.000Z",
      "buy",
      "1",
      "11",
      poolAddress,
      "conflicting-duplicate",
    ),
  ];
  const dataset = datasetFrom([
    duplicate,
    duplicate,
    ...ambiguousRoute,
    ...sameSecond,
    ...conflictingDuplicate,
  ]);

  assert.equal(dataset.coverage.duplicateRecords, 1);
  assert.equal(dataset.coverage.ambiguousTransactions, 2);
  assert.equal(dataset.coverage.ambiguousTimestampGroups, 1);
  assert.equal(dataset.events.length, 1);
  assert.equal(dataset.events[0].transactionHashes.length, 1);
});

test("first entries are compared with the largest completed positive hourly move", () => {
  const dataset = datasetFrom(
    [
      trade(
        "before",
        buyerAddress,
        "2026-12-09T08:30:00.000Z",
        "buy",
        "1",
        "10",
      ),
      trade(
        "during",
        unknownSellerAddress,
        "2026-12-09T09:30:00.000Z",
        "buy",
        "1",
        "10",
      ),
      trade(
        "after",
        quoteAddress,
        "2026-12-09T10:30:00.000Z",
        "buy",
        "1",
        "10",
      ),
    ],
    [
      candle("2026-12-09T08:00:00.000Z", "10", "10"),
      candle("2026-12-09T09:00:00.000Z", "10", "20"),
      candle("2026-12-09T10:00:00.000Z", "20", "22"),
    ],
  );
  const snapshot = calculateOutcomeSnapshot(dataset);

  assert.deepEqual(
    snapshot.participants.map((participant) => participant.cohort),
    ["before_event", "during_event", "after_event"],
  );
  assert.equal(dataset.priceEvent?.startedAt, "2026-12-09T09:00:00.000Z");
  assert.equal(dataset.priceEvent?.observedAt, "2026-12-09T10:00:00.000Z");
  assert.equal(dataset.priceEvent?.returnPercent, 100);
  assert.deepEqual(dataset.eventCoverage, { before: 1, during: 1, after: 1 });
});

test("future or incomplete candles are not used to define a price event", () => {
  const dataset = datasetFrom(
    [
      trade(
        "trade",
        buyerAddress,
        "2026-12-09T10:30:00.000Z",
        "buy",
        "1",
        "10",
      ),
    ],
    [
      candle("2026-12-09T08:00:00.000Z", "10", "10"),
      candle("2026-12-09T09:00:00.000Z", "10", "10"),
      candle("2026-12-09T10:00:00.000Z", "20", "40"),
    ],
  );

  assert.equal(dataset.priceEvent, null);
  assert.equal(calculateOutcomeSnapshot(dataset).participants[0].cohort, "no_event");
});

test("paginated trade samples retain rows beyond the initial provider page", () => {
  const trades = Array.from({ length: 601 }, (_, index) =>
    trade(
      `trade-${index}`,
      buyerAddress,
      new Date(Date.parse("2026-12-09T10:00:00.000Z") + index * 1000).toISOString(),
      "buy",
      "1",
      "10",
      poolAddress,
      `signature-${index}`,
    ),
  );
  const dataset = datasetFrom(trades);

  assert.equal(dataset.coverage.providerRecords, 601);
  assert.equal(dataset.coverage.includedRecords, 601);
  assert.equal(dataset.coverage.sampleLimitReached, false);
  assert.equal(dataset.events.length, 601);
});

test("trade sample processing cap is enforced and reported", () => {
  const trades = Array.from({ length: 301 }, (_, index) =>
    trade(
      `trade-${index}`,
      buyerAddress,
      new Date(Date.parse("2026-12-09T10:00:00.000Z") + index * 1000).toISOString(),
      "buy",
      "1",
      "10",
      poolAddress,
      `signature-${index}`,
    ),
  );
  const dataset = datasetFrom(trades, undefined, 300);

  assert.equal(dataset.coverage.providerRecords, 300);
  assert.equal(dataset.coverage.includedRecords, 300);
  assert.equal(dataset.coverage.sampleLimitReached, true);
  assert.equal(dataset.events.length, 300);
});

test("malformed and duplicate hourly candles are counted instead of trusted", () => {
  const validCandle = candle("2026-12-09T09:00:00.000Z", "10", "11");
  const dataset = datasetFrom(
    [
      trade(
        "trade",
        buyerAddress,
        "2026-12-09T10:30:00.000Z",
        "buy",
        "1",
        "10",
      ),
    ],
    [validCandle, [], validCandle],
  );

  assert.equal(dataset.coverage.candleRecords, 1);
  assert.equal(dataset.coverage.invalidCandleRecords, 1);
  assert.equal(dataset.coverage.duplicateCandleRecords, 1);
});

test("provider records for other mints are excluded and reported in coverage", () => {
  const wrongMint = trade(
    "wrong-mint",
    buyerAddress,
    "2026-12-09T10:00:00.000Z",
    "buy",
    "10",
    "100",
  );
  wrongMint.attributes.to_token_address = quoteAddress;

  const dataset = datasetFrom([
    trade(
      "buy-1",
      buyerAddress,
      "2026-12-09T10:00:00.000Z",
      "buy",
      "10",
      "100",
    ),
    wrongMint,
  ]);

  assert.equal(dataset.coverage.providerRecords, 2);
  assert.equal(dataset.coverage.includedRecords, 1);
  assert.equal(dataset.coverage.invalidRecords, 1);
});

test("pool token identity and malformed provider payloads fail explicitly", () => {
  assert.equal(
    participantOutcomeTokenAddress({
      data: {
        relationships: {
          base_token: { data: { id: `solana_${tokenAddress}` } },
        },
      },
    }),
    tokenAddress,
  );
  assert.throws(
    () =>
      participantOutcomeDatasetFromProvider(
        "invalid",
        {},
        { data: [] },
        "2026-12-09T12:00:00.000Z",
      ),
    /valid Solana pool/,
  );
  assert.throws(
    () =>
      participantOutcomeDatasetFromProvider(
        poolAddress,
        {
          data: {
            attributes: {},
            relationships: { base_token: { data: { id: tokenAddress } } },
          },
        },
        {},
        "2026-12-09T12:00:00.000Z",
      ),
    /unexpected shape/,
  );
});
