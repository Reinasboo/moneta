import { calculateRealizedPnlFIFO, multiplyDecimalStrings, sumDecimalStrings } from "./financial-intelligence";
import { isSolanaPublicKey } from "./solana";

const tradePageSize = 300;
const sampleRecordLimit = 30_000;

export type EntryCohort =
  | "before_event"
  | "during_event"
  | "after_event"
  | "unresolved"
  | "no_event";

export type ObservedSwap = {
  id: string;
  transactionHashes: string[];
  poolAddresses: string[];
  blockNumber: number | null;
  traderAddress: string;
  occurredAt: string;
  direction: "buy" | "sell";
  tokenAmount: string;
  valueUsd: string;
};

export type ObservedMark = {
  observedAt: string;
  priceUsd: string;
  source: "token_hourly" | "selected_pool";
};

export type HistoricalCandle = {
  startedAt: string;
  observedAt: string;
  openPriceUsd: string;
  closePriceUsd: string;
};

export type ObservedPriceEvent = {
  startedAt: string;
  observedAt: string;
  returnPercent: number;
};

export type ParticipantOutcomeDataset = {
  poolAddress: string;
  poolName: string;
  tokenAddress: string;
  poolDetailMark: ObservedMark | null;
  candles: HistoricalCandle[];
  historicalMarks: ObservedMark[];
  priceEvent: ObservedPriceEvent | null;
  eventCoverage: {
    before: number;
    during: number;
    after: number;
  };
  observedAt: string;
  events: ObservedSwap[];
  coverage: {
    requestedTradeLimit: number;
    providerRecords: number;
    recordsWithBlockNumber: number;
    includedRecords: number;
    invalidRecords: number;
    duplicateRecords: number;
    ambiguousTransactions: number;
    ambiguousTimestampGroups: number;
    poolCount: number;
    candleRecords: number;
    invalidCandleRecords: number;
    duplicateCandleRecords: number;
    sampleLimitReached: boolean;
    markHistoryStatus: "available" | "unavailable";
    windowStart: string | null;
    windowEnd: string | null;
  };
};

export type ParticipantOutcome = {
  address: string;
  cohort: EntryCohort;
  firstObservedBuyAt: string | null;
  tradeCount: number;
  buyCount: number;
  sellCount: number;
  matchedDisposalCount: number;
  reportedBuyVolumeUsd: string;
  reportedSellVolumeUsd: string;
  matchedRealizedPnlUsd: string;
  unknownBasisTokenAmount: string;
  openTokenAmount: string;
  openCostBasisUsd: string;
  markValueUsd: string | null;
  unrealizedPnlUsd: string | null;
  outcomeUsd: string | null;
  status: "holding" | "exited" | "basis_unknown";
};

export type CohortSummary = {
  cohort: "all" | EntryCohort;
  participantCount: number;
  knownOutcomeCount: number;
  medianOutcomeUsd: number | null;
  holdingCount: number;
  exitedCount: number;
  basisUnknownCount: number;
  reportedBuyVolumeUsd: string;
  reportedSellVolumeUsd: string;
  matchedRealizedPnlUsd: string;
  topDecileGainShare: number | null;
};

export type OutcomeSnapshot = {
  asOf: string | null;
  eventCount: number;
  markPriceUsd: string | null;
  markObservedAt: string | null;
  markSource: ObservedMark["source"] | null;
  participants: ParticipantOutcome[];
  cohorts: CohortSummary[];
};

export type SameSlotEntryBurst = {
  blockNumber: number;
  participantAddresses: string[];
  transactionHashes: string[];
  firstObservedAt: string;
  lastObservedAt: string;
  reportedBuyVolumeUsd: string;
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function positiveDecimal(value: unknown): string | null {
  const raw =
    typeof value === "string" || typeof value === "number"
      ? String(value)
      : null;
  if (!raw || raw.length > 200) return null;
  const normalized = multiplyDecimalStrings("1", raw);
  if (!normalized || !Number.isFinite(Number(normalized)) || Number(normalized) <= 0)
    return null;
  return normalized;
}

function solanaAddress(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const address = value.startsWith("solana_") ? value.slice("solana_".length) : value;
  return isSolanaPublicKey(address) ? address : null;
}

export function participantOutcomeTokenAddress(poolPayload: unknown): string {
  const pool = record(record(poolPayload).data);
  const relationships = record(pool.relationships);
  const baseToken = record(record(relationships.base_token).data);
  const tokenAddress = solanaAddress(baseToken.id);
  if (!tokenAddress)
    throw new Error("The pool response did not identify a valid base token.");
  return tokenAddress;
}

function isoTimestamp(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

function blockNumber(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : NaN;
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

export function participantOutcomeDatasetFromProvider(
  poolAddress: string,
  poolPayload: unknown,
  tradesPayload: unknown,
  observedAt: string,
  ohlcvPayload: unknown = { data: { attributes: { ohlcv_list: [] } } },
  markHistoryStatus: "available" | "unavailable" = "available",
  maxTradeRecords = sampleRecordLimit,
): ParticipantOutcomeDataset {
  if (!isSolanaPublicKey(poolAddress))
    throw new Error("A valid Solana pool address is required.");
  if (
    !Number.isSafeInteger(maxTradeRecords) ||
    maxTradeRecords < 1 ||
    maxTradeRecords > sampleRecordLimit
  )
    throw new Error("The participant trade sample limit is invalid.");
  const pool = record(record(poolPayload).data);
  const attributes = record(pool.attributes);
  const tokenAddress = participantOutcomeTokenAddress(poolPayload);

  const tradeRecords = record(tradesPayload).data;
  if (!Array.isArray(tradeRecords))
    throw new Error("The token trade response has an unexpected shape.");

  type RawSwap = Omit<
    ObservedSwap,
    "id" | "transactionHashes" | "poolAddresses"
  > & {
    transactionHash: string;
    poolAddress: string;
    blockNumber: number | null;
  };
  const providerRows = tradeRecords.slice(0, maxTradeRecords);
  const recordsBySignature = new Map<string, RawSwap[]>();
  const reportedBlocksBySignature = new Map<string, Set<number>>();
  const exactRows = new Map<string, string>();
  const conflictingSignatures = new Set<string>();
  const coveredPools = new Set<string>();
  let invalidRecords = 0;
  let duplicateRecords = 0;
  let ambiguousTransactions = 0;
  let ambiguousTimestampGroups = 0;

  for (const raw of providerRows) {
    const item = record(raw);
    const trade = record(item.attributes);
    const traderAddress = solanaAddress(trade.tx_from_address);
    const fromToken = solanaAddress(trade.from_token_address);
    const toToken = solanaAddress(trade.to_token_address);
    const fromIsToken = fromToken === tokenAddress;
    const toIsToken = toToken === tokenAddress;
    const direction = fromIsToken === toIsToken
      ? null
      : fromIsToken
        ? "sell"
        : "buy";
    const tokenAmount = positiveDecimal(
      direction === "buy" ? trade.to_token_amount : trade.from_token_amount,
    );
    const valueUsd = positiveDecimal(trade.volume_in_usd);
    const occurredAt = isoTimestamp(trade.block_timestamp);
    const transactionHash =
      typeof trade.tx_hash === "string" ? trade.tx_hash.trim() : "";
    const reportedPool = solanaAddress(trade.pool_address);
    const observedBlockNumber = blockNumber(trade.block_number);

    if (
      item.type !== "trade" ||
      trade.is_anomalous === true ||
      !traderAddress ||
      !direction ||
      !tokenAmount ||
      !valueUsd ||
      !occurredAt ||
      Date.parse(occurredAt) > Date.parse(observedAt) ||
      !transactionHash ||
      transactionHash.length > 200 ||
      !reportedPool
    ) {
      invalidRecords += 1;
      continue;
    }

    const exactKey = JSON.stringify([
      transactionHash,
      reportedPool,
      traderAddress,
      occurredAt,
      direction,
      tokenAmount,
    ]);
    if (observedBlockNumber !== null) {
      const signatureBlocks =
        reportedBlocksBySignature.get(transactionHash) ?? new Set<number>();
      signatureBlocks.add(observedBlockNumber);
      reportedBlocksBySignature.set(transactionHash, signatureBlocks);
    }
    const previousValue = exactRows.get(exactKey);
    if (previousValue !== undefined) {
      if (previousValue === valueUsd) duplicateRecords += 1;
      else conflictingSignatures.add(transactionHash);
      continue;
    }
    exactRows.set(exactKey, valueUsd);
    coveredPools.add(reportedPool);
    const rows = recordsBySignature.get(transactionHash) ?? [];
    rows.push({
      transactionHash,
      traderAddress,
      occurredAt,
      direction,
      tokenAmount,
      valueUsd,
      poolAddress: reportedPool,
      blockNumber: observedBlockNumber,
    });
    recordsBySignature.set(transactionHash, rows);
  }

  const signatureEvents: ObservedSwap[] = [];
  for (const [transactionHash, rows] of recordsBySignature) {
    const first = rows[0];
    const blocks = new Set([
      ...(reportedBlocksBySignature.get(transactionHash) ?? []),
      ...rows
        .map((row) => row.blockNumber)
        .filter((value): value is number => value !== null),
    ]);
    if (
      conflictingSignatures.has(transactionHash) ||
      blocks.size > 1 ||
      rows.some(
        (row) =>
          row.traderAddress !== first.traderAddress ||
          row.occurredAt !== first.occurredAt ||
          row.direction !== first.direction,
      )
    ) {
      ambiguousTransactions += 1;
      continue;
    }
    const tokenAmount = sumDecimalStrings(rows.map((row) => row.tokenAmount));
    const valueUsd = sumDecimalStrings(rows.map((row) => row.valueUsd));
    if (!tokenAmount || !valueUsd) {
      invalidRecords += rows.length;
      continue;
    }
    signatureEvents.push({
      id: `${transactionHash}:${first.direction}`,
      transactionHashes: [transactionHash],
      poolAddresses: [...new Set(rows.map((row) => row.poolAddress))].sort(),
      blockNumber: blocks.size === 1 ? [...blocks][0] : null,
      traderAddress: first.traderAddress,
      occurredAt: first.occurredAt,
      direction: first.direction,
      tokenAmount,
      valueUsd,
    });
  }

  const eventsByAddressAndTime = new Map<string, ObservedSwap[]>();
  for (const event of signatureEvents) {
    const key = `${event.traderAddress}\u0000${event.occurredAt}`;
    const rows = eventsByAddressAndTime.get(key) ?? [];
    rows.push(event);
    eventsByAddressAndTime.set(key, rows);
  }
  const events: ObservedSwap[] = [];
  for (const rows of eventsByAddressAndTime.values()) {
    const first = rows[0];
    const blocks = new Set(
      rows
        .map((row) => row.blockNumber)
        .filter((value): value is number => value !== null),
    );
    if (rows.some((row) => row.direction !== first.direction)) {
      ambiguousTimestampGroups += 1;
      continue;
    }
    const tokenAmount = sumDecimalStrings(rows.map((row) => row.tokenAmount));
    const valueUsd = sumDecimalStrings(rows.map((row) => row.valueUsd));
    if (!tokenAmount || !valueUsd) {
      invalidRecords += rows.length;
      continue;
    }
    const transactionHashes = [
      ...new Set(rows.flatMap((row) => row.transactionHashes)),
    ].sort();
    events.push({
      id: `${first.traderAddress}:${first.occurredAt}:${first.direction}`,
      transactionHashes,
      poolAddresses: [...new Set(rows.flatMap((row) => row.poolAddresses))].sort(),
      blockNumber: blocks.size === 1 ? [...blocks][0] : null,
      traderAddress: first.traderAddress,
      occurredAt: first.occurredAt,
      direction: first.direction,
      tokenAmount,
      valueUsd,
    });
  }
  events.sort(
    (left, right) =>
      Date.parse(left.occurredAt) - Date.parse(right.occurredAt) ||
      left.id.localeCompare(right.id),
  );
  const markPriceUsd = positiveDecimal(attributes.base_token_price_usd);
  const markObservedAt = isoTimestamp(attributes.last_trade_timestamp);
  const poolDetailMark =
    markPriceUsd && markObservedAt
      ? {
          observedAt: markObservedAt,
          priceUsd: markPriceUsd,
          source: "selected_pool" as const,
        }
      : null;
  const chartData = record(record(ohlcvPayload).data);
  const chartAttributes = record(chartData.attributes);
  const ohlcv = chartAttributes.ohlcv_list;
  if (!Array.isArray(ohlcv))
    throw new Error("The token price history response has an unexpected shape.");
  const candlesByStart = new Map<number, HistoricalCandle>();
  const conflictingCandles = new Set<number>();
  let invalidCandleRecords = 0;
  let duplicateCandleRecords = 0;
  for (const row of ohlcv) {
    if (!Array.isArray(row) || row.length < 5) {
      invalidCandleRecords += 1;
      continue;
    }
    const rawTimestamp = Number(row[0]);
    const open = positiveDecimal(row[1]);
    const close = positiveDecimal(row[4]);
    if (!Number.isFinite(rawTimestamp) || rawTimestamp <= 0 || !open || !close) {
      invalidCandleRecords += 1;
      continue;
    }
    const timestampMs =
      rawTimestamp < 1e12 ? rawTimestamp * 1000 : rawTimestamp;
    if (!Number.isFinite(timestampMs) || timestampMs > 8.64e15) {
      invalidCandleRecords += 1;
      continue;
    }
    const observedMs = timestampMs + 60 * 60 * 1000;
    if (observedMs > 8.64e15 || observedMs > Date.parse(observedAt)) {
      invalidCandleRecords += 1;
      continue;
    }
    if (conflictingCandles.has(timestampMs)) {
      invalidCandleRecords += 1;
      continue;
    }
    const previous = candlesByStart.get(timestampMs);
    if (previous) {
      if (previous.openPriceUsd === open && previous.closePriceUsd === close) {
        duplicateCandleRecords += 1;
      } else {
        candlesByStart.delete(timestampMs);
        conflictingCandles.add(timestampMs);
        invalidCandleRecords += 2;
      }
      continue;
    }
    candlesByStart.set(timestampMs, {
      startedAt: new Date(timestampMs).toISOString(),
      observedAt: new Date(observedMs).toISOString(),
      openPriceUsd: open,
      closePriceUsd: close,
    });
  }
  const candles = [...candlesByStart.values()].sort(
    (left, right) => Date.parse(left.startedAt) - Date.parse(right.startedAt),
  );
  const historicalMarks: ObservedMark[] = candles.map((candle) => ({
    observedAt: candle.observedAt,
    priceUsd: candle.closePriceUsd,
    source: "token_hourly",
  }));
  const windowStart = events[0]?.occurredAt ?? null;
  const windowEnd = events.at(-1)?.occurredAt ?? null;
  const priceEvent =
    windowEnd === null
      ? null
      : largestHourlyGain(candles, Date.parse(windowEnd));
  const eventCoverage = { before: 0, during: 0, after: 0 };
  if (priceEvent) {
    const firstBuys = new Map<string, number>();
    for (const event of events) {
      const occurredAt = Date.parse(event.occurredAt);
      if (
        event.direction === "buy" &&
        (!firstBuys.has(event.traderAddress) ||
          occurredAt < firstBuys.get(event.traderAddress)!)
      )
        firstBuys.set(event.traderAddress, occurredAt);
    }
    for (const occurredAt of firstBuys.values()) {
      if (occurredAt < Date.parse(priceEvent.startedAt))
        eventCoverage.before += 1;
      else if (occurredAt < Date.parse(priceEvent.observedAt))
        eventCoverage.during += 1;
      else eventCoverage.after += 1;
    }
  }

  return {
    poolAddress,
    poolName:
      typeof attributes.name === "string"
        ? attributes.name.slice(0, 120)
        : tokenAddress,
    tokenAddress,
    poolDetailMark,
    candles,
    historicalMarks,
    priceEvent,
    eventCoverage,
    observedAt,
    events,
    coverage: {
      requestedTradeLimit: maxTradeRecords,
      providerRecords: providerRows.length,
      recordsWithBlockNumber: providerRows.filter((item) => {
        const trade = record(record(item).attributes);
        return blockNumber(trade.block_number) !== null;
      }).length,
      includedRecords: events.length,
      invalidRecords,
      duplicateRecords,
      ambiguousTransactions,
      ambiguousTimestampGroups,
      poolCount: coveredPools.size,
      candleRecords: candles.length,
      invalidCandleRecords,
      duplicateCandleRecords,
      sampleLimitReached: tradeRecords.length >= maxTradeRecords,
      markHistoryStatus,
      windowStart,
      windowEnd,
    },
  };
}

function largestHourlyGain(
  candles: HistoricalCandle[],
  latestTradeAt: number,
): ObservedPriceEvent | null {
  let best: ObservedPriceEvent | null = null;
  for (const current of candles) {
    if (Date.parse(current.observedAt) > latestTradeAt) continue;
    const open = Number(current.openPriceUsd);
    const currentClose = Number(current.closePriceUsd);
    const returnPercent = ((currentClose - open) / open) * 100;
    if (
      Number.isFinite(returnPercent) &&
      returnPercent > 0 &&
      (!best || returnPercent > best.returnPercent)
    ) {
      best = {
        startedAt: current.startedAt,
        observedAt: current.observedAt,
        returnPercent,
      };
    }
  }
  return best;
}

function decimalNumber(value: string): number | null {
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  values.sort((left, right) => left - right);
  const middle = Math.floor(values.length / 2);
  return values.length % 2 === 0
    ? (values[middle - 1] + values[middle]) / 2
    : values[middle];
}

function subtractDecimal(left: string, right: string): string {
  return sumDecimalStrings([left, `-${right}`]) ?? "0";
}

function cohortFor(
  firstBuyAt: string | null,
  priceEvent: ObservedPriceEvent | null,
): EntryCohort {
  if (!firstBuyAt) return "unresolved";
  if (!priceEvent) return "no_event";
  const firstBuyTime = Date.parse(firstBuyAt);
  if (firstBuyTime < Date.parse(priceEvent.startedAt)) return "before_event";
  if (firstBuyTime < Date.parse(priceEvent.observedAt)) return "during_event";
  return "after_event";
}

function markAt(
  dataset: ParticipantOutcomeDataset,
  timestamp: number,
): ObservedMark | null {
  const candidates = dataset.historicalMarks.filter(
    (mark) => Date.parse(mark.observedAt) <= timestamp,
  );
  if (
    dataset.poolDetailMark &&
    Date.parse(dataset.poolDetailMark.observedAt) <= timestamp
  ) {
    candidates.push(dataset.poolDetailMark);
  }
  candidates.sort(
    (left, right) =>
      Date.parse(right.observedAt) - Date.parse(left.observedAt) ||
      (left.source === right.source
        ? 0
        : left.source === "token_hourly"
          ? -1
          : 1),
  );
  return candidates[0] ?? null;
}

function summarizeCohort(
  cohort: CohortSummary["cohort"],
  participants: ParticipantOutcome[],
): CohortSummary {
  const knownOutcomes = participants
    .map((participant) =>
      participant.outcomeUsd === null
        ? null
        : decimalNumber(participant.outcomeUsd),
    )
    .filter((value): value is number => value !== null);
  const positiveGains = participants
    .map((participant) => decimalNumber(participant.matchedRealizedPnlUsd) ?? 0)
    .filter((value) => value > 0)
    .sort((left, right) => right - left);
  const allPositiveGains = positiveGains.reduce((total, value) => total + value, 0);
  const topDecileCount = Math.max(1, Math.ceil(positiveGains.length / 10));
  const topDecileGainShare =
    allPositiveGains > 0
      ? positiveGains.slice(0, topDecileCount).reduce((total, value) => total + value, 0) /
        allPositiveGains
      : null;

  return {
    cohort,
    participantCount: participants.length,
    knownOutcomeCount: knownOutcomes.length,
    medianOutcomeUsd: median(knownOutcomes),
    holdingCount: participants.filter((participant) => participant.status === "holding").length,
    exitedCount: participants.filter((participant) => participant.status === "exited").length,
    basisUnknownCount: participants.filter(
      (participant) => participant.status === "basis_unknown",
    ).length,
    reportedBuyVolumeUsd:
      sumDecimalStrings(
        participants.map((participant) => participant.reportedBuyVolumeUsd),
      ) ??
      "0",
    reportedSellVolumeUsd:
      sumDecimalStrings(
        participants.map((participant) => participant.reportedSellVolumeUsd),
      ) ??
      "0",
    matchedRealizedPnlUsd:
      sumDecimalStrings(participants.map((participant) => participant.matchedRealizedPnlUsd)) ??
      "0",
    topDecileGainShare,
  };
}

export function calculateOutcomeSnapshot(
  dataset: ParticipantOutcomeDataset,
  eventLimit = dataset.events.length,
): OutcomeSnapshot {
  const limit = Math.max(0, Math.min(dataset.events.length, Math.floor(eventLimit)));
  const events = dataset.events.slice(0, limit);
  const asOf = events.at(-1)?.occurredAt ?? null;
  const currentMark = asOf ? markAt(dataset, Date.parse(asOf)) : null;
  const firstBuys = new Map<string, string>();
  for (const event of events) {
    if (
      event.direction === "buy" &&
      (!firstBuys.has(event.traderAddress) ||
        Date.parse(event.occurredAt) <
          Date.parse(firstBuys.get(event.traderAddress)!))
    ) {
      firstBuys.set(event.traderAddress, event.occurredAt);
    }
  }

  const eventsByAddress = new Map<string, ObservedSwap[]>();
  for (const event of events) {
    const participantEvents = eventsByAddress.get(event.traderAddress) ?? [];
    participantEvents.push(event);
    eventsByAddress.set(event.traderAddress, participantEvents);
  }

  const participants: ParticipantOutcome[] = [];
  for (const [address, participantEvents] of eventsByAddress) {
    const buys = participantEvents.filter((event) => event.direction === "buy");
    const sells = participantEvents.filter((event) => event.direction === "sell");
    const costBasisEvents = participantEvents.map((event, sequence) =>
      event.direction === "buy"
        ? {
            kind: "acquisition" as const,
            eventId: event.id,
            assetId: dataset.tokenAddress,
            quantity: event.tokenAmount,
            totalCost: event.valueUsd,
            currency: "USD",
            occurredAt: event.occurredAt,
            sequence,
          }
        : {
            kind: "disposal" as const,
            eventId: event.id,
            assetId: dataset.tokenAddress,
            quantity: event.tokenAmount,
            totalProceeds: event.valueUsd,
            currency: "USD",
            occurredAt: event.occurredAt,
            sequence,
          },
    );
    const realized = calculateRealizedPnlFIFO(costBasisEvents);
    const matchByAcquisition = new Map<
      string,
      Array<{ quantity: string; costBasis: string }>
    >();
    for (const result of realized) {
      for (const match of result.matches) {
        const matches = matchByAcquisition.get(match.acquisitionEventId) ?? [];
        matches.push({ quantity: match.quantity, costBasis: match.costBasis });
        matchByAcquisition.set(match.acquisitionEventId, matches);
      }
    }
    const openAmounts = buys.map((buy) => {
      const matches = matchByAcquisition.get(buy.id) ?? [];
      const consumedQuantity = sumDecimalStrings(matches.map((match) => match.quantity)) ?? "0";
      const consumedCost = sumDecimalStrings(matches.map((match) => match.costBasis)) ?? "0";
      return {
        quantity: subtractDecimal(buy.tokenAmount, consumedQuantity),
        cost: subtractDecimal(buy.valueUsd, consumedCost),
      };
    });
    const openTokenAmount = sumDecimalStrings(openAmounts.map((amount) => amount.quantity)) ?? "0";
    const openCostBasisUsd = sumDecimalStrings(openAmounts.map((amount) => amount.cost)) ?? "0";
    const markValueUsd =
      currentMark && Number(openTokenAmount) > 0
        ? multiplyDecimalStrings(openTokenAmount, currentMark.priceUsd)
        : Number(openTokenAmount) > 0
          ? null
          : "0";
    const unrealizedPnlUsd =
      markValueUsd === null
        ? null
        : subtractDecimal(markValueUsd, openCostBasisUsd);
    const matchedRealizedPnlUsd =
      sumDecimalStrings(realized.map((result) => result.realizedPnl)) ?? "0";
    const sellIds = new Set(sells.map((sell) => sell.id));
    const matchedDisposalCount = realized.filter(
      (result) =>
        sellIds.has(result.eventId) && result.matchedQuantity !== "0",
    ).length;
    const unknownBasisTokenAmount =
      sumDecimalStrings(realized.map((result) => result.unmatchedQuantity)) ?? "0";
    const hasUnknownBasis = Number(unknownBasisTokenAmount) > 0;
    const outcomeUsd =
      hasUnknownBasis || unrealizedPnlUsd === null
        ? null
        : sumDecimalStrings([matchedRealizedPnlUsd, unrealizedPnlUsd]);
    const status: ParticipantOutcome["status"] =
      hasUnknownBasis
        ? "basis_unknown"
        : Number(openTokenAmount) > 0
          ? "holding"
          : "exited";
    const firstObservedBuyAt = firstBuys.get(address) ?? null;

    participants.push({
      address,
      cohort: cohortFor(firstObservedBuyAt, dataset.priceEvent),
      firstObservedBuyAt,
      tradeCount: participantEvents.length,
      buyCount: buys.length,
      sellCount: sells.length,
      matchedDisposalCount,
      reportedBuyVolumeUsd:
        sumDecimalStrings(buys.map((event) => event.valueUsd)) ?? "0",
      reportedSellVolumeUsd:
        sumDecimalStrings(sells.map((event) => event.valueUsd)) ?? "0",
      matchedRealizedPnlUsd,
      unknownBasisTokenAmount,
      openTokenAmount,
      openCostBasisUsd,
      markValueUsd,
      unrealizedPnlUsd,
      outcomeUsd,
      status,
    });
  }

  participants.sort(
    (left, right) =>
      (left.firstObservedBuyAt ?? "").localeCompare(right.firstObservedBuyAt ?? "") ||
      left.address.localeCompare(right.address),
  );
  const cohortNames: CohortSummary["cohort"][] = [
    "all",
    "before_event",
    "during_event",
    "after_event",
    "unresolved",
    "no_event",
  ];
  const cohorts = cohortNames.map((cohort) =>
    summarizeCohort(
      cohort,
      cohort === "all"
        ? participants
        : participants.filter((participant) => participant.cohort === cohort),
    ),
  );

  return {
    asOf,
    eventCount: events.length,
    markPriceUsd: currentMark?.priceUsd ?? null,
    markObservedAt: currentMark?.observedAt ?? null,
    markSource: currentMark?.source ?? null,
    participants,
    cohorts,
  };
}

export function sameSlotEntryBursts(
  dataset: ParticipantOutcomeDataset,
): SameSlotEntryBurst[] {
  const firstBuys = new Map<string, ObservedSwap>();
  for (const event of dataset.events) {
    if (
      event.direction === "buy" &&
      (!firstBuys.has(event.traderAddress) ||
        Date.parse(event.occurredAt) <
          Date.parse(firstBuys.get(event.traderAddress)!.occurredAt))
    )
      firstBuys.set(event.traderAddress, event);
  }

  const entriesBySlot = new Map<number, ObservedSwap[]>();
  for (const event of firstBuys.values()) {
    if (event.blockNumber === null) continue;
    const entries = entriesBySlot.get(event.blockNumber) ?? [];
    entries.push(event);
    entriesBySlot.set(event.blockNumber, entries);
  }

  return [...entriesBySlot.entries()]
    .filter(([, entries]) => entries.length >= 3)
    .map(([slot, entries]) => ({
      blockNumber: slot,
      participantAddresses: entries
        .map((event) => event.traderAddress)
        .sort(),
      transactionHashes: [
        ...new Set(entries.flatMap((event) => event.transactionHashes)),
      ].sort(),
      firstObservedAt: entries
        .map((event) => event.occurredAt)
        .sort()[0],
      lastObservedAt: entries
        .map((event) => event.occurredAt)
        .sort()
        .at(-1)!,
      reportedBuyVolumeUsd:
        sumDecimalStrings(entries.map((event) => event.valueUsd)) ?? "0",
    }))
    .sort(
      (left, right) =>
        right.participantAddresses.length - left.participantAddresses.length ||
        left.blockNumber - right.blockNumber,
    );
}

export const participantOutcomeTradeLimit = tradePageSize;
export const participantOutcomeSampleRecordLimit = sampleRecordLimit;
