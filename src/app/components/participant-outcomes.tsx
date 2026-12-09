"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MarketStory } from "@/lib/market-stories";
import {
  calculateOutcomeSnapshot,
  participantOutcomeDatasetFromProvider,
  participantOutcomeSampleRecordLimit,
  participantOutcomeTradeLimit,
  sameSlotEntryBursts,
  type EntryCohort,
  type CohortSummary,
  type ParticipantOutcome,
  type ParticipantOutcomeDataset,
} from "@/lib/participant-outcomes";
import type {
  ParticipantProvenanceResponse,
  ParticipantTransferTrace,
  TokenTransferEvidence,
} from "@/lib/participant-provenance";
import styles from "./participant-outcomes.module.css";

type CohortFilter = "all" | EntryCohort;
type StatusFilter = "all" | "holding" | "exited" | "basis_unknown";
type SizeFilter = "all" | "smaller" | "larger";
type ParticipantSort = "entry" | "outcome_desc" | "outcome_asc" | "realized_desc";

const historyPageBatchLimit = 100;
const maximumEvidenceLinks = 10;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMarketStory(value: unknown): value is MarketStory {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.pool === "string" &&
    typeof value.title === "string" &&
    typeof value.summary === "string" &&
    typeof value.meaning === "string" &&
    (typeof value.token === "string" || value.token === null) &&
    (typeof value.liquidityUsd === "number" || value.liquidityUsd === null) &&
    (typeof value.volumeUsd === "number" || value.volumeUsd === null) &&
    (typeof value.change24h === "number" || value.change24h === null) &&
    typeof value.sourceUrl === "string" &&
    typeof value.observedAt === "string"
  );
}

function isDataset(value: unknown): value is ParticipantOutcomeDataset {
  if (!isRecord(value) || !isRecord(value.coverage) || !Array.isArray(value.events))
    return false;
  return (
    typeof value.poolAddress === "string" &&
    typeof value.poolName === "string" &&
    typeof value.tokenAddress === "string" &&
    (value.poolDetailMark === null ||
      (isRecord(value.poolDetailMark) &&
        typeof value.poolDetailMark.observedAt === "string" &&
        typeof value.poolDetailMark.priceUsd === "string" &&
        value.poolDetailMark.source === "selected_pool")) &&
    typeof value.observedAt === "string" &&
    Array.isArray(value.historicalMarks) &&
    value.historicalMarks.every(
      (mark) =>
        isRecord(mark) &&
        typeof mark.observedAt === "string" &&
        typeof mark.priceUsd === "string" &&
        mark.source === "token_hourly",
    ) &&
    Array.isArray(value.candles) &&
    value.candles.every(
      (candle) =>
        isRecord(candle) &&
        typeof candle.startedAt === "string" &&
        typeof candle.observedAt === "string" &&
        typeof candle.openPriceUsd === "string" &&
        typeof candle.closePriceUsd === "string",
    ) &&
    (value.priceEvent === null ||
      (isRecord(value.priceEvent) &&
        typeof value.priceEvent.startedAt === "string" &&
        typeof value.priceEvent.observedAt === "string" &&
        typeof value.priceEvent.returnPercent === "number")) &&
    isRecord(value.eventCoverage) &&
    typeof value.eventCoverage.before === "number" &&
    typeof value.eventCoverage.during === "number" &&
    typeof value.eventCoverage.after === "number" &&
    typeof value.coverage.invalidRecords === "number" &&
    typeof value.coverage.recordsWithBlockNumber === "number" &&
    typeof value.coverage.duplicateRecords === "number" &&
    typeof value.coverage.ambiguousTransactions === "number" &&
    typeof value.coverage.ambiguousTimestampGroups === "number" &&
    typeof value.coverage.poolCount === "number" &&
    typeof value.coverage.candleRecords === "number" &&
    typeof value.coverage.invalidCandleRecords === "number" &&
    typeof value.coverage.duplicateCandleRecords === "number" &&
    value.events.every(
      (event) =>
        isRecord(event) &&
        Array.isArray(event.transactionHashes) &&
        event.transactionHashes.every((hash) => typeof hash === "string") &&
        Array.isArray(event.poolAddresses) &&
        event.poolAddresses.every((pool) => typeof pool === "string"),
    ) &&
    value.events.every(
      (event) =>
        isRecord(event) &&
        typeof event.id === "string" &&
        (typeof event.blockNumber === "number" || event.blockNumber === null) &&
        typeof event.traderAddress === "string" &&
        typeof event.occurredAt === "string" &&
        (event.direction === "buy" || event.direction === "sell") &&
        typeof event.tokenAmount === "string" &&
        typeof event.valueUsd === "string",
    ) &&
    typeof value.coverage.requestedTradeLimit === "number" &&
    typeof value.coverage.providerRecords === "number" &&
    typeof value.coverage.includedRecords === "number" &&
    typeof value.coverage.sampleLimitReached === "boolean" &&
    (value.coverage.markHistoryStatus === "available" ||
      value.coverage.markHistoryStatus === "unavailable") &&
    (typeof value.coverage.windowStart === "string" ||
      value.coverage.windowStart === null) &&
    (typeof value.coverage.windowEnd === "string" ||
      value.coverage.windowEnd === null)
  );
}

function isTransferEvidence(value: unknown): value is TokenTransferEvidence {
  return (
    isRecord(value) &&
    typeof value.sourceAddress === "string" &&
    typeof value.destinationAddress === "string" &&
    typeof value.tokenAddress === "string" &&
    (typeof value.amount === "string" || value.amount === null) &&
    typeof value.occurredAt === "string" &&
    typeof value.transactionHash === "string" &&
    (typeof value.blockNumber === "number" || value.blockNumber === null)
  );
}

function isParticipantTransferTrace(
  value: unknown,
): value is ParticipantTransferTrace {
  return (
    isRecord(value) &&
    typeof value.address === "string" &&
    typeof value.firstObservedSellAt === "string" &&
    typeof value.missingTokenAmount === "string" &&
    (value.status === "traced" ||
      value.status === "no_matching_transfer" ||
      value.status === "provider_error") &&
    (typeof value.errorMessage === "string" || value.errorMessage === null) &&
    Array.isArray(value.directTransfers) &&
    value.directTransfers.every(isTransferEvidence) &&
    Array.isArray(value.upstreamTransfers) &&
    value.upstreamTransfers.every(isTransferEvidence) &&
    typeof value.directPagesRead === "number" &&
    typeof value.upstreamPagesRead === "number" &&
    typeof value.moreDirectHistoryAvailable === "boolean" &&
    typeof value.moreUpstreamHistoryAvailable === "boolean"
  );
}

function isProvenanceResponse(
  value: unknown,
): value is ParticipantProvenanceResponse {
  return (
    isRecord(value) &&
    value.source === "CoinGecko Onchain" &&
    typeof value.tokenAddress === "string" &&
    Array.isArray(value.results) &&
    value.results.every(isParticipantTransferTrace) &&
    Array.isArray(value.sharedSourceClusters) &&
    value.sharedSourceClusters.every(
      (cluster) =>
        isRecord(cluster) &&
        typeof cluster.sourceAddress === "string" &&
        (cluster.hop === 1 || cluster.hop === 2) &&
        Array.isArray(cluster.participantAddresses) &&
        cluster.participantAddresses.every(
          (address) => typeof address === "string",
        ) &&
        Array.isArray(cluster.intermediateAddresses) &&
        cluster.intermediateAddresses.every(
          (address) => typeof address === "string",
        ) &&
        typeof cluster.transferCount === "number" &&
        typeof cluster.knownTokenAmount === "string" &&
        typeof cluster.unknownAmountCount === "number" &&
        Array.isArray(cluster.transactionHashes) &&
        cluster.transactionHashes.every(
          (hash) => typeof hash === "string",
        ),
    ) &&
    isRecord(value.coverage) &&
    typeof value.coverage.targetsScanned === "number" &&
    typeof value.coverage.transferPagesRead === "number" &&
    typeof value.coverage.upstreamAddressesDiscovered === "number" &&
    typeof value.coverage.upstreamAddressesScanned === "number" &&
    typeof value.coverage.upstreamTransferPagesRead === "number" &&
    typeof value.coverage.upstreamScanFailures === "number" &&
    typeof value.coverage.targetsWithMoreHistory === "number"
  );
}

function isNextCursor(value: unknown): value is string | null {
  return (
    value === null ||
    (typeof value === "string" &&
      value.length > 0 &&
      value.length <= 2048 &&
      !/[\u0000-\u001f\u007f]/.test(value))
  );
}

function datasetFromRawRows(
  dataset: ParticipantOutcomeDataset,
  tradeRows: unknown[],
  candleRows: unknown[],
) {
  return participantOutcomeDatasetFromProvider(
    dataset.poolAddress,
    {
      data: {
        attributes: {
          name: dataset.poolName,
          base_token_price_usd: dataset.poolDetailMark?.priceUsd ?? null,
          last_trade_timestamp: dataset.poolDetailMark?.observedAt ?? null,
        },
        relationships: {
          base_token: { data: { id: `solana_${dataset.tokenAddress}` } },
        },
      },
    },
    { data: tradeRows },
    dataset.observedAt,
    { data: { attributes: { ohlcv_list: candleRows } } },
    dataset.coverage.markHistoryStatus,
    participantOutcomeSampleRecordLimit,
  );
}

function formatUsd(
  value: string | number | null,
  missingLabel = "Not calculable",
) {
  if (value === null || !Number.isFinite(Number(value))) return missingLabel;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatUsdPrice(value: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 12,
  }).format(Number(value));
}

function formatPercent(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function cohortLabel(cohort: EntryCohort) {
  switch (cohort) {
    case "before_event":
      return "Before largest hourly gain";
    case "during_event":
      return "During gain hour";
    case "after_event":
      return "After largest hourly gain";
    case "unresolved":
      return "Purchase not found";
    case "no_event":
      return "No positive hourly event";
  }
}

function isParticipantSort(value: string): value is ParticipantSort {
  return (
    value === "entry" ||
    value === "outcome_desc" ||
    value === "outcome_asc" ||
    value === "realized_desc"
  );
}

function shortAddress(address: string) {
  return `${address.slice(0, 5)}…${address.slice(-5)}`;
}

function formatTime(value: string | null) {
  return value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Timestamp not provided";
}

function outcomeLabel(participant: ParticipantOutcome) {
  if (participant.outcomeUsd !== null) return formatUsd(participant.outcomeUsd);
  const reasons: string[] = [];
  if (Number(participant.unknownBasisTokenAmount) > 0)
    reasons.push(
      `We couldn't find the purchase cost for ${participant.unknownBasisTokenAmount} tokens sold`,
    );
  if (
    Number(participant.openTokenAmount) > 0 &&
    participant.markValueUsd === null
  )
    reasons.push(
      `No price is available at this time for the ${participant.openTokenAmount} tokens remaining`,
    );
  return reasons.length ? reasons.join("; ") : "Not enough history to calculate";
}

function positionLabel(participant: ParticipantOutcome) {
  const details: string[] = [];
  if (Number(participant.openTokenAmount) > 0) {
    details.push(
      `${participant.openTokenAmount} tokens remaining in these trades · value ${formatUsd(
        participant.markValueUsd,
        "price unavailable at this time",
      )}`,
    );
  }
  if (Number(participant.unknownBasisTokenAmount) > 0)
    details.push(
      `Purchase cost missing for ${participant.unknownBasisTokenAmount} tokens sold`,
    );
  return details.length ? details.join("; ") : "All tokens bought in this sample were sold";
}

function cohortOutcomeLabel(summary: CohortSummary) {
  if (summary.participantCount === 0) return "No addresses in this group";
  if (summary.knownOutcomeCount === 0) {
    return summary.basisUnknownCount === summary.participantCount
      ? "Purchase costs missing"
      : "Not enough history";
  }
  return formatUsd(summary.medianOutcomeUsd);
}

export default function ParticipantOutcomes() {
  const [stories, setStories] = useState<MarketStory[]>([]);
  const [pool, setPool] = useState("");
  const [dataset, setDataset] = useState<ParticipantOutcomeDataset | null>(null);
  const [rawTradeRows, setRawTradeRows] = useState<unknown[]>([]);
  const [rawCandleRows, setRawCandleRows] = useState<unknown[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingStories, setLoadingStories] = useState(true);
  const [loadingOutcomes, setLoadingOutcomes] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderPagesLoaded, setOlderPagesLoaded] = useState(0);
  const [olderHistoryMessage, setOlderHistoryMessage] = useState("");
  const [provenance, setProvenance] =
    useState<ParticipantProvenanceResponse | null>(null);
  const [provenanceQueryKey, setProvenanceQueryKey] = useState("");
  const [provenanceError, setProvenanceError] = useState("");
  const [loadingProvenance, setLoadingProvenance] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [eventIndex, setEventIndex] = useState(0);
  const [cohort, setCohort] = useState<CohortFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [size, setSize] = useState<SizeFilter>("all");
  const [sort, setSort] = useState<ParticipantSort>("entry");
  const [selectedAddress, setSelectedAddress] = useState("");
  const olderControllerRef = useRef<AbortController | null>(null);
  const provenanceControllerRef = useRef<AbortController | null>(null);
  const seenCursorsRef = useRef(new Set<string>());

  useEffect(() => {
    const controller = new AbortController();
    setLoadingStories(true);
    fetch("/api/brief", { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok || !isRecord(payload) || !Array.isArray(payload.data))
          throw new Error("Trending Solana pools could not be loaded.");
        const rows = payload.data.filter(isMarketStory);
        setStories(rows);
        setPool((current) => current || rows[0]?.pool || "");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : "Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingStories(false);
      });
    return () => controller.abort();
  }, [version]);

  useEffect(() => {
    if (!pool) return;
    const controller = new AbortController();
    setDataset(null);
    setRawTradeRows([]);
    setRawCandleRows([]);
    setNextCursor(null);
    setOlderHistoryMessage("");
    setProvenance(null);
    setProvenanceQueryKey("");
    setProvenanceError("");
    setLoadingProvenance(false);
    provenanceControllerRef.current?.abort();
    provenanceControllerRef.current = null;
    seenCursorsRef.current.clear();
    setError("");
    setSelectedAddress("");
    setEventIndex(0);
    setLoadingOutcomes(true);
    fetch(`/api/research/outcomes?pool=${encodeURIComponent(pool)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (
          !response.ok ||
          !isRecord(payload) ||
          !isDataset(payload.data) ||
          !Array.isArray(payload.rawTradeRows) ||
          !Array.isArray(payload.rawCandleRows) ||
          !isNextCursor(payload.nextCursor)
        )
          throw new Error(
            isRecord(payload) && typeof payload.error === "string"
              ? payload.error
              : "Participant data could not be read.",
          );
        setDataset(payload.data);
        setRawTradeRows(payload.rawTradeRows);
        setRawCandleRows(payload.rawCandleRows);
        setNextCursor(payload.nextCursor);
        if (payload.nextCursor) seenCursorsRef.current.add(payload.nextCursor);
        else if (
          payload.data.priceEvent &&
          payload.data.eventCoverage.before === 0
        )
          setOlderHistoryMessage(
            "The provider supplied no older-page cursor. Pre-move participant coverage cannot be established, so cross-event comparison remains incomplete.",
          );
        setEventIndex(Math.max(0, payload.data.events.length - 1));
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : "Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingOutcomes(false);
      });
    return () => {
      controller.abort();
      olderControllerRef.current?.abort();
      olderControllerRef.current = null;
    };
  }, [pool, version]);

  const snapshot = useMemo(
    () =>
      dataset
        ? calculateOutcomeSnapshot(dataset, eventIndex + 1)
        : null,
    [dataset, eventIndex],
  );
  const selectedCohort = snapshot?.cohorts.find((item) => item.cohort === cohort);
  const entryCohortNames: EntryCohort[] = dataset?.priceEvent
    ? ["before_event", "during_event", "after_event", "unresolved"]
    : ["no_event", "unresolved"];
  const comparisonCohorts = (snapshot?.cohorts ?? []).filter(
    (item) =>
      item.cohort !== "all" && entryCohortNames.includes(item.cohort),
  );
  const heldPositions = snapshot?.participants
    .filter((participant) => participant.status === "holding" && participant.markValueUsd !== null)
    .map((participant) => Number(participant.markValueUsd))
    .filter(Number.isFinite)
    .sort((left, right) => left - right) ?? [];
  const sizeBoundary = heldPositions.length
    ? heldPositions[Math.floor((heldPositions.length - 1) / 2)]
    : null;
  const filteredParticipants = (snapshot?.participants ?? [])
    .filter((item) => {
    if (cohort !== "all" && item.cohort !== cohort) return false;
    if (status !== "all" && item.status !== status) return false;
    if (size !== "all") {
      if (item.status !== "holding" || item.markValueUsd === null || sizeBoundary === null)
        return false;
      const positionValue = Number(item.markValueUsd);
      if (size === "smaller" && positionValue >= sizeBoundary) return false;
      if (size === "larger" && positionValue < sizeBoundary) return false;
    }
    return true;
    })
    .sort((left, right) => {
      if (sort === "entry")
        return (left.firstObservedBuyAt ?? "").localeCompare(
          right.firstObservedBuyAt ?? "",
        );
      if (sort === "realized_desc")
        return (
          Number(right.matchedRealizedPnlUsd) -
          Number(left.matchedRealizedPnlUsd)
        );
      if (left.outcomeUsd === null) return right.outcomeUsd === null ? 0 : 1;
      if (right.outcomeUsd === null) return -1;
      return sort === "outcome_desc"
        ? Number(right.outcomeUsd) - Number(left.outcomeUsd)
        : Number(left.outcomeUsd) - Number(right.outcomeUsd);
    });
  const visibleParticipants = filteredParticipants.slice(0, 50);
  const selectedParticipant = visibleParticipants.find(
    (participant) => participant.address === selectedAddress,
  );
  const selectedTrades =
    dataset?.events.slice(0, eventIndex + 1).filter(
      (event) =>
        event.traderAddress === selectedAddress,
    ) ?? [];
  const traceTargets = useMemo(() => {
    if (!dataset || !snapshot) return [];
    const firstSellAt = new Map<string, string>();
    for (const event of dataset.events.slice(0, eventIndex + 1)) {
      if (event.direction !== "sell") continue;
      const current = firstSellAt.get(event.traderAddress);
      if (!current || Date.parse(event.occurredAt) < Date.parse(current))
        firstSellAt.set(event.traderAddress, event.occurredAt);
    }
    return snapshot.participants
      .filter(
        (participant) =>
          Number(participant.unknownBasisTokenAmount) > 0 &&
          firstSellAt.has(participant.address),
      )
      .sort(
        (left, right) =>
          Number(right.reportedSellVolumeUsd) -
          Number(left.reportedSellVolumeUsd),
      )
      .slice(0, 10)
      .map((participant) => ({
        address: participant.address,
        firstObservedSellAt: firstSellAt.get(participant.address)!,
        missingTokenAmount: participant.unknownBasisTokenAmount,
      }));
  }, [dataset, eventIndex, snapshot]);
  const currentProvenanceKey = JSON.stringify([
    dataset?.tokenAddress ?? "",
    traceTargets,
  ]);
  const activeProvenance =
    provenanceQueryKey === currentProvenanceKey ? provenance : null;
  const sameSlotBursts = useMemo(
    () =>
      dataset
        ? sameSlotEntryBursts({
            ...dataset,
            events: dataset.events.slice(0, eventIndex + 1),
          })
        : [],
    [dataset, eventIndex],
  );

  useEffect(() => {
    setProvenanceError("");
    const controller = provenanceControllerRef.current;
    if (!controller) return;
    controller.abort();
    provenanceControllerRef.current = null;
    setLoadingProvenance(false);
  }, [currentProvenanceKey]);

  async function traceTokenOrigins() {
    if (!dataset || traceTargets.length === 0 || loadingProvenance) return;
    provenanceControllerRef.current?.abort();
    const controller = new AbortController();
    provenanceControllerRef.current = controller;
    setLoadingProvenance(true);
    setProvenanceError("");
    try {
      const response = await fetch("/api/research/outcomes/provenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tokenAddress: dataset.tokenAddress,
          targets: traceTargets,
        }),
        signal: controller.signal,
      });
      const payload: unknown = await response.json();
      if (!response.ok || !isProvenanceResponse(payload))
        throw new Error(
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Token transfer provenance could not be read.",
        );
      setProvenance(payload);
      setProvenanceQueryKey(currentProvenanceKey);
    } catch (cause) {
      if (!controller.signal.aborted)
        setProvenanceError(
          cause instanceof Error
            ? cause.message
            : "Token transfer provenance could not be read.",
        );
    } finally {
      if (provenanceControllerRef.current === controller) {
        setLoadingProvenance(false);
        provenanceControllerRef.current = null;
      }
    }
  }
  async function loadOlderHistory() {
    if (!dataset || !nextCursor || loadingOlder) return;

    const controller = new AbortController();
    olderControllerRef.current = controller;
    setLoadingOlder(true);
    setOlderPagesLoaded(0);
    setOlderHistoryMessage("");

    let rows = rawTradeRows;
    let cursor: string | null = nextCursor;
    let updatedDataset = dataset;
    let pagesLoaded = 0;
    let message = "";
    const needsPreEventCoverage =
      dataset.priceEvent !== null && dataset.eventCoverage.before === 0;

    try {
      while (
        cursor &&
        pagesLoaded < historyPageBatchLimit &&
        rows.length < participantOutcomeSampleRecordLimit &&
        !controller.signal.aborted
      ) {
        const search = new URLSearchParams({
          pool: dataset.poolAddress,
          token: dataset.tokenAddress,
          cursor,
        });
        const response = await fetch(`/api/research/outcomes?${search}`, {
          signal: controller.signal,
        });
        const payload: unknown = await response.json();
        if (
          !response.ok ||
          !isRecord(payload) ||
          !Array.isArray(payload.trades) ||
          payload.trades.length > participantOutcomeTradeLimit ||
          !isNextCursor(payload.nextCursor)
        )
          throw new Error(
            isRecord(payload) && typeof payload.error === "string"
              ? payload.error
              : "Older token trades could not be read.",
          );

        if (payload.trades.length === 0) {
          cursor = null;
          message = "The provider returned no older trade records.";
          break;
        }

        rows = [
          ...rows,
          ...payload.trades.slice(
            0,
            participantOutcomeSampleRecordLimit - rows.length,
          ),
        ];
        pagesLoaded += 1;
        updatedDataset = datasetFromRawRows(dataset, rows, rawCandleRows);
        setOlderPagesLoaded(pagesLoaded);

        const followingCursor = payload.nextCursor;
        if (!followingCursor) {
          cursor = null;
          message = "The provider has no additional trade pages.";
          break;
        }
        if (seenCursorsRef.current.has(followingCursor)) {
          cursor = null;
          message =
            "The provider repeated a pagination cursor. Loading stopped to avoid duplicating history.";
          break;
        }
        seenCursorsRef.current.add(followingCursor);
        cursor = followingCursor;

        if (
          needsPreEventCoverage &&
          updatedDataset.eventCoverage.before > 0
        ) {
          message =
            "The loaded sample now includes first observed acquisitions before the measured price move.";
          break;
        }
        if (rows.length >= participantOutcomeSampleRecordLimit) {
          cursor = null;
          message =
            "The 30,000-record processing limit was reached; older provider pages were not loaded.";
          break;
        }
        if (pagesLoaded < historyPageBatchLimit && cursor) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      if (!message && controller.signal.aborted)
        message = "History loading paused. Successfully loaded pages are kept.";
      else if (!message && pagesLoaded === historyPageBatchLimit)
        message = `Loaded ${historyPageBatchLimit} older pages. Continue to extend the sample.`;
    } catch (cause) {
      message = controller.signal.aborted
        ? "History loading paused. Successfully loaded pages are kept."
        : cause instanceof Error
          ? cause.message
          : "Older token trades could not be loaded.";
    } finally {
      if (olderControllerRef.current === controller) {
        setRawTradeRows(rows);
        setDataset(updatedDataset);
        setEventIndex(Math.max(0, updatedDataset.events.length - 1));
        setSelectedAddress("");
        setNextCursor(cursor);
        setOlderHistoryMessage(message);
        setLoadingOlder(false);
        olderControllerRef.current = null;
      }
    }
  }

  function chooseCohort(value: CohortFilter) {
    setCohort(value);
    setSelectedAddress("");
  }

  return (
    <section className={`money-summary ${styles.workspace}`} aria-labelledby="outcomes-title">
      <header className="money-summary-heading">
        <div>
          <p className="money-caption">MONETA / MARKET EXPLORER</p>
          <h2 id="outcomes-title">Beneath the price.<br /><span className={styles.heroAccent}>Follow the activity.</span></h2>
          <p className="money-support">
            Explore the wallets behind a Solana market move. See when they
            entered, what they sold, and how their observed positions changed.
          </p>
        </div>
      </header>

      <section className="intelligence-block" aria-label="Trending pool selection">
        <div className="block-heading">
          <h3>Start with a market</h3>
          <span>Trending on Solana</span>
        </div>
        <p className={styles.scopeNote}>
          Pick a market to explore. We'll look at trades for its token across
          the Solana pools covered by CoinGecko.
        </p>
        {loadingStories && <p role="status">Loading trending Solana pools…</p>}
        {!loadingStories && stories.length === 0 && (
          <p role="status">No trending pools are available right now.</p>
        )}
        <div className={styles.poolChoices}>
          {stories.map((story) => (
            <button
              className={styles.poolChoice}
              key={story.pool}
              type="button"
              aria-pressed={pool === story.pool}
              onClick={() => setPool(story.pool)}
            >
              <strong>{story.title.split(":")[0].split(/ (?:rose|fell) /)[0]}</strong>
              <span className={story.change24h !== null && story.change24h < 0 ? styles.negative : styles.positive}>
                {story.change24h === null ? "Explore activity" : `${story.change24h >= 0 ? "+" : ""}${story.change24h.toFixed(1)}%`} <small>24h</small>
              </span>
              <small>{story.liquidityUsd === null ? "Source didn't report pool liquidity" : `${formatUsd(story.liquidityUsd)} liquidity`}</small>
            </button>
          ))}
        </div>
      </section>

      {error && (
        <p className="form-error" role="status">
          {error}{" "}
          <button className="text-button" onClick={() => setVersion((value) => value + 1)}>
            Try again
          </button>
        </p>
      )}
      {loadingOutcomes && <p role="status">Loading recent token-wide swaps…</p>}

      {dataset && snapshot && (
        <div className={styles.explorer}>
          <section className="intelligence-block">
            <div className={styles.toolbar}>
              <div>
                <p className="money-caption">YOUR SELECTED MARKET</p>
                <h3>{dataset.poolName}</h3>
                <p>
                  Base token{" "}
                  <a
                    className={styles.sourceLink}
                    href={`https://solscan.io/token/${encodeURIComponent(dataset.tokenAddress)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {shortAddress(dataset.tokenAddress)}
                  </a>
                  {snapshot.markPriceUsd
                    ? ` · ${formatUsdPrice(snapshot.markPriceUsd)} · ${snapshot.markSource === "token_hourly" ? "token-wide hourly close" : "selected-pool last-trade mark"} · observed ${formatTime(snapshot.markObservedAt)}`
                    : " · no time-valid mark by this point"}
                </p>
                <p className={styles.scopeNote}>
                  The selected pool identifies the token. Recent trade activity
                  and hourly price history are aggregated across{" "}
                  {dataset.coverage.poolCount} observed Solana pools.
                </p>
              </div>
              <a
                className={styles.sourceLink}
                href={`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(dataset.poolAddress)}`}
                target="_blank"
                rel="noreferrer"
              >
                Open pool chart
              </a>
            </div>

            <div className={styles.eventAnchor} aria-label="Price event anchor">
              <strong>
                {dataset.priceEvent
                  ? `Largest observed one-hour gain: ${formatPercent(dataset.priceEvent.returnPercent)}`
                  : "No comparable positive hourly gain detected"}
              </strong>
              {dataset.priceEvent ? (
                <span>
                  {formatTime(dataset.priceEvent.startedAt)}–{" "}
                  {formatTime(dataset.priceEvent.observedAt)}
                </span>
              ) : (
                <span>
                  {dataset.coverage.markHistoryStatus === "unavailable"
                    ? "CoinGecko returned no token-wide hourly candles, so no hourly price event can be measured."
                    : dataset.candles.length < 2
                      ? "There are too few valid hourly candles to compare prices."
                      : "No positive one-hour candle return was observed before the end of this trade sample."}
                </span>
              )}
              <small>
                We group addresses by their first purchase in the loaded trades:
                before, during, or after this price move. Earlier purchases may
                sit outside this history.
              </small>
              <small>
                First purchases found: {dataset.eventCoverage.before} before,{" "}
                {dataset.eventCoverage.during} during, and{" "}
                {dataset.eventCoverage.after} after the move.
              </small>
            </div>

            {dataset.priceEvent &&
              (dataset.eventCoverage.before === 0 ||
                dataset.eventCoverage.after === 0) && (
                <p className={styles.scopeNote} role="status">
                  {dataset.eventCoverage.before === 0
                    ? "We haven't found purchases before this move in the loaded trades yet."
                    : "We haven't found first purchases after this move in the loaded trades."}{" "}
                  We need activity on both sides to compare these groups.
                </p>
              )}

            {nextCursor && !dataset.coverage.sampleLimitReached && (
              <div className={styles.historyControls}>
                <button
                  type="button"
                  className={styles.historyButton}
                  onClick={() => {
                    if (loadingOlder) olderControllerRef.current?.abort();
                    else void loadOlderHistory();
                  }}
                  aria-label={
                    loadingOlder ? "Stop loading older trades" : "Load older trades"
                  }
                >
                  {loadingOlder
                    ? "Stop loading older trades"
                    : dataset.priceEvent && dataset.eventCoverage.before === 0
                    ? "Load history until pre-move activity"
                      : "Load older trade history"}
                </button>
                <span>
                  {loadingOlder
                    ? `Loading older pages (${olderPagesLoaded}/${historyPageBatchLimit} in this batch)…`
                    : `Loads up to ${historyPageBatchLimit} pages; stops at pre-move acquisitions, provider end, or the 30,000-record cap.`}
                </span>
              </div>
            )}
            {olderHistoryMessage && (
              <p className={styles.scopeNote} role="status">
                {olderHistoryMessage}
              </p>
            )}

            {dataset.events.length === 0 ? (
              <p role="status">
                The provider returned no usable swaps for this pool. No
                participant outcomes can be calculated.
              </p>
            ) : (
              <>
                <label className={styles.timeline}>
                  <span className={styles.timelineHeader}>
                    <strong>Replay the activity</strong>
                    <time>{formatTime(snapshot.asOf)}</time>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={dataset.events.length - 1}
                    step={1}
                    value={Math.min(eventIndex, dataset.events.length - 1)}
                    onChange={(event) => {
                      setEventIndex(Number(event.target.value));
                      setSelectedAddress("");
                    }}
                    aria-label="Observed trade timeline"
                  />
                  <small>
                    {formatTime(dataset.coverage.windowStart)} to{" "}
                    {formatTime(dataset.coverage.windowEnd)} · showing{" "}
                    {snapshot.eventCount} of {dataset.events.length} included
                    swaps
                  </small>
                </label>

                <div className={styles.filters}>
                  <div className={styles.filterGroup} aria-label="Entry cohort">
                    <span>When they first bought</span>
                    {(
                      [
                        ["all", "All"],
                        ["before_event", "Before move"],
                        ["during_event", "During move hour"],
                        ["after_event", "After move"],
                        ["unresolved", "Purchase not found"],
                        ["no_event", "No positive move"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={cohort === value}
                        onClick={() => chooseCohort(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className={styles.filterGroup} aria-label="Observed position status">
                    <span>Position in this sample</span>
                    {(
                      [
                        ["all", "All"],
                        ["holding", "Tokens remaining"],
                        ["exited", "Exited"],
                        ["basis_unknown", "Purchase cost missing"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={status === value}
                        onClick={() => setStatus(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className={styles.filterGroup} aria-label="Observed position size">
                    <span>Position size</span>
                    {(
                      [
                        ["all", "All sizes"],
                        ["smaller", "Smaller positions"],
                        ["larger", "Larger positions"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={size === value}
                        disabled={value !== "all" && heldPositions.length < 2}
                        onClick={() => setSize(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          {dataset.events.length > 0 && (
            <section
              className={styles.cohortComparison}
              aria-label="Entry-group outcome comparison"
            >
              {comparisonCohorts.map((summary) => {
                if (summary.cohort === "all") return null;
                return (
                  <button
                    className={styles.cohortCard}
                    key={summary.cohort}
                    type="button"
                    aria-pressed={cohort === summary.cohort}
                    onClick={() => chooseCohort(summary.cohort)}
                  >
                    <span>{cohortLabel(summary.cohort)}</span>
                    <span className={styles.cardLabel}>{summary.medianOutcomeUsd === null ? "Addresses in this group" : "Median sample outcome"}</span>
                    <strong>{summary.medianOutcomeUsd === null ? summary.participantCount : cohortOutcomeLabel(summary)}</strong>
                    <small>
                      Enough history for {summary.knownOutcomeCount} of{" "}
                      {summary.participantCount} addresses
                    </small>
                    <small>
                      {summary.holdingCount} with tokens remaining ·{" "}
                      {summary.exitedCount} exited ·{" "}
                      {summary.basisUnknownCount} missing purchase costs
                    </small>
                    <small>
                      Reported buy volume{" "}
                      {formatUsd(summary.reportedBuyVolumeUsd)} · sell
                      volume {formatUsd(summary.reportedSellVolumeUsd)}
                    </small>
                  </button>
                );
              })}
            </section>
          )}

          {dataset.events.length > 0 && selectedCohort && (
            <>
              <div className={styles.metrics} aria-label="Selected cohort summary">
                <div className={styles.metric}>
                  <span>Addresses in this group</span>
                  <strong>{selectedCohort.participantCount}</strong>
                  <small>
                    Enough history to calculate results for {selectedCohort.knownOutcomeCount}
                  </small>
                </div>
                {selectedCohort.medianOutcomeUsd !== null && <div className={styles.metric}>
                  <span>Middle result in this sample</span>
                  <strong>{cohortOutcomeLabel(selectedCohort)}</strong>
                  <small>
                    {selectedCohort.knownOutcomeCount} of{" "}
                    {selectedCohort.participantCount} addresses have enough
                    history to calculate a result.
                  </small>
                </div>}
                <div className={styles.metric}>
                  <span>Gain or loss on matched sales</span>
                  <strong>{formatUsd(selectedCohort.matchedRealizedPnlUsd)}</strong>
                  <small>
                    Sales with a known purchase cost. The oldest purchases are matched first.
                  </small>
                </div>
                <div className={styles.metric}>
                  <span>Reported USD buy volume</span>
                  <strong>
                    {formatUsd(selectedCohort.reportedBuyVolumeUsd)}
                  </strong>
                  <small>CoinGecko USD volume for included buy records.</small>
                </div>
                <div className={styles.metric}>
                  <span>Reported USD sell volume</span>
                  <strong>
                    {formatUsd(selectedCohort.reportedSellVolumeUsd)}
                  </strong>
                  <small>
                    CoinGecko USD volume for included sells; not user-specific
                    cash proceeds or profit.
                  </small>
                </div>
                {selectedCohort.topDecileGainShare !== null && <div className={styles.metric}>
                  <span>Top 10% share of positive matched realized gains</span>
                  <strong>
                    {selectedCohort.topDecileGainShare === null
                      ? selectedCohort.participantCount === 0
                        ? "No observations"
                        : selectedCohort.knownOutcomeCount === 0
                          ? "No calculable outcomes"
                          : "No positive matched gains"
                      : `${(selectedCohort.topDecileGainShare * 100).toFixed(1)}%`}
                  </strong>
                  <small>Share of positive matched realized gains in this group.</small>
                </div>}
              </div>

              <section className="intelligence-block" aria-label="Token origin tracing">
                <header className={styles.participantHeader}>
                  <div>
                    <h3>Where did the tokens come from?</h3>
                    <p>
                      Some sales have no purchase in this history. Check earlier
                      incoming transfers for up to {traceTargets.length} addresses
                      with the most sell volume.
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.historyButton}
                    disabled={traceTargets.length === 0 || loadingProvenance}
                    onClick={() => void traceTokenOrigins()}
                  >
                    {loadingProvenance
                      ? "Tracing token sources…"
                      : "Trace incoming transfers"}
                  </button>
                </header>
                <p className={styles.scopeNote}>
                  CoinGecko Onchain transfer pages are scanned for this mint
                  (up to two 100-record pages per address), then one earlier
                  transfer hop is checked for direct senders. Transfers explain
                  token flow; they do not establish acquisition cost, token
                  ownership, or whether the same fungible units were forwarded.
                </p>
                {traceTargets.length === 0 && (
                  <p role="status">
                    No unresolved observed sale basis is present at this
                    timeline point, so there are no addresses to trace.
                  </p>
                )}
                {provenanceError && (
                  <p className="form-error" role="status">
                    {provenanceError}
                  </p>
                )}
                {activeProvenance && (
                  <>
                    <p className={styles.scopeNote} role="status">
                      Scanned {activeProvenance.coverage.targetsScanned} target
                      addresses using{" "}
                      {activeProvenance.coverage.transferPagesRead} transfer
                      pages. Found{" "}
                      {activeProvenance.coverage.upstreamAddressesDiscovered}{" "}
                      direct senders; checked{" "}
                      {activeProvenance.coverage.upstreamAddressesScanned} using{" "}
                      {activeProvenance.coverage.upstreamTransferPagesRead}{" "}
                      upstream pages.
                      {activeProvenance.coverage.upstreamAddressesScanned <
                        activeProvenance.coverage.upstreamAddressesDiscovered &&
                        ` ${activeProvenance.coverage.upstreamAddressesDiscovered - activeProvenance.coverage.upstreamAddressesScanned} sender histories were outside the scan limit.`}
                      {activeProvenance.coverage.targetsWithMoreHistory > 0 &&
                        ` Older provider pages remain unscanned for ${activeProvenance.coverage.targetsWithMoreHistory} address histories.`}
                      {activeProvenance.coverage.upstreamScanFailures > 0 &&
                        ` ${activeProvenance.coverage.upstreamScanFailures} sender histories could not be read.`}
                    </p>
                    {activeProvenance.sharedSourceClusters.length > 0 && (
                      <div className={styles.sourceClusters}>
                        <h4>Candidate shared-source links</h4>
                        <p>
                          These are repeated transfer paths in the scanned
                          sample, not proof of common ownership or coordination.
                        </p>
                        {activeProvenance.sharedSourceClusters
                          .slice(0, 20)
                          .map((cluster) => {
                            const visibleIntermediates =
                              cluster.intermediateAddresses.slice(
                                0,
                                maximumEvidenceLinks,
                              );
                            const visibleTransactions =
                              cluster.transactionHashes.slice(
                                0,
                                maximumEvidenceLinks,
                              );
                            return (
                              <article
                                className={styles.sourceCluster}
                                key={`${cluster.hop}:${cluster.sourceAddress}`}
                              >
                                <strong>
                                  {cluster.hop === 1
                                    ? "Direct sender"
                                    : "One-hop upstream sender"}
                                </strong>
                                <a
                                  href={`https://solscan.io/account/${encodeURIComponent(cluster.sourceAddress)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {shortAddress(cluster.sourceAddress)}
                                </a>
                                <span>
                                  Linked to {cluster.participantAddresses.length}{" "}
                                  unresolved addresses · {cluster.transferCount}{" "}
                                  observed transfers ·{" "}
                                  {cluster.knownTokenAmount} known tokens at this
                                  hop
                                  {cluster.unknownAmountCount > 0
                                    ? ` · ${cluster.unknownAmountCount} transfer amounts not decoded`
                                    : ""}
                                </span>
                                {visibleIntermediates.length > 0 && (
                                  <small>
                                    Via {visibleIntermediates
                                      .map(shortAddress)
                                      .join(", ")}
                                    {cluster.intermediateAddresses.length >
                                    visibleIntermediates.length
                                      ? ` · ${cluster.intermediateAddresses.length - visibleIntermediates.length} more intermediaries omitted`
                                      : ""}
                                  </small>
                                )}
                                <div className={styles.evidenceLinks}>
                                  {visibleTransactions.map((hash) => (
                                    <a
                                      key={hash}
                                      href={`https://solscan.io/tx/${encodeURIComponent(hash)}`}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      Transfer transaction
                                    </a>
                                  ))}
                                </div>
                                {cluster.transactionHashes.length >
                                  visibleTransactions.length && (
                                  <small>
                                    Showing {visibleTransactions.length} of{" "}
                                    {cluster.transactionHashes.length} transfer
                                    transaction links.
                                  </small>
                                )}
                              </article>
                            );
                          })}
                        {activeProvenance.sharedSourceClusters.length > 20 && (
                          <small>
                            Showing 20 of{" "}
                            {activeProvenance.sharedSourceClusters.length}{" "}
                            candidate links, ordered by linked participant count.
                          </small>
                        )}
                      </div>
                    )}
                    <div className={styles.traceResults}>
                      {activeProvenance.results.map((result) => (
                        <article className={styles.traceResult} key={result.address}>
                          <header>
                            <a
                              href={`https://solscan.io/account/${encodeURIComponent(result.address)}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {shortAddress(result.address)}
                            </a>
                            <span>
                              {result.missingTokenAmount} tokens sold without
                              observed trade-sample basis
                            </span>
                          </header>
                          <small>
                            First observed sale: {formatTime(result.firstObservedSellAt)}
                          </small>
                          {result.errorMessage && (
                            <p role="status">{result.errorMessage}</p>
                          )}
                          {result.directTransfers.length === 0 &&
                            result.status !== "provider_error" && (
                              <p>
                                No matching incoming transfer was found in{" "}
                                {result.directPagesRead} scanned pages before
                                the first observed sale
                                {result.moreDirectHistoryAvailable
                                  ? "; older pages remain unscanned."
                                  : "."}
                              </p>
                            )}
                          {result.directTransfers.slice(0, 20).map((transfer) => (
                            <div
                              className={styles.transferEvidence}
                              key={`direct:${transfer.transactionHash}:${transfer.sourceAddress}`}
                            >
                              <span>
                                Received{" "}
                                {transfer.amount === null
                                  ? "an undecoded amount"
                                  : `${transfer.amount} tokens`}{" "}
                                from{" "}
                                <a
                                  href={`https://solscan.io/account/${encodeURIComponent(transfer.sourceAddress)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {shortAddress(transfer.sourceAddress)}
                                </a>{" "}
                                · {formatTime(transfer.occurredAt)}
                              </span>
                              <a
                                href={`https://solscan.io/tx/${encodeURIComponent(transfer.transactionHash)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                View transfer
                              </a>
                            </div>
                          ))}
                          {result.directTransfers.length > 20 && (
                            <small>
                              Showing 20 of {result.directTransfers.length}{" "}
                              incoming transfers, newest first.
                            </small>
                          )}
                          {result.upstreamTransfers.slice(0, 20).map((transfer) => (
                            <div
                              className={styles.transferEvidence}
                              key={`upstream:${transfer.transactionHash}:${transfer.sourceAddress}`}
                            >
                              <span>
                                Earlier incoming flow:{" "}
                                <a
                                  href={`https://solscan.io/account/${encodeURIComponent(transfer.sourceAddress)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {shortAddress(transfer.sourceAddress)}
                                </a>{" "}
                                → {shortAddress(transfer.destinationAddress)} ·{" "}
                                {transfer.amount === null
                                  ? "amount not decoded"
                                  : `${transfer.amount} tokens`}{" "}
                                · {formatTime(transfer.occurredAt)}
                              </span>
                              <a
                                href={`https://solscan.io/tx/${encodeURIComponent(transfer.transactionHash)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                View earlier transfer
                              </a>
                            </div>
                          ))}
                          {result.upstreamTransfers.length > 20 && (
                            <small>
                              Showing 20 of {result.upstreamTransfers.length}{" "}
                              matching upstream transfers, newest first.
                            </small>
                          )}
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </section>

              <section className="intelligence-block" aria-label="Same-slot entry bursts">
                <header className={styles.participantHeader}>
                  <div>
                    <h3>Same-slot first-entry bursts</h3>
                    <p>
                      Candidate bundle-like activity: at least three addresses
                      whose first observed buy in this sample occurred in the
                      same reported Solana slot.
                    </p>
                  </div>
                  <span>
                    Slot data on {dataset.coverage.recordsWithBlockNumber} of{" "}
                    {dataset.coverage.providerRecords} provider trades
                  </span>
                </header>
                <p className={styles.scopeNote}>
                  Same-slot timing is not proof of a Jito bundle, shared
                  control, or coordinated intent. No authoritative bundle
                  metadata is provided here.
                </p>
                {sameSlotBursts.length === 0 ? (
                  <p role="status">
                    No burst met the three-address same-slot rule in the loaded
                    sample with available slot data.
                  </p>
                ) : (
                  <div className={styles.traceResults}>
                    {sameSlotBursts.slice(0, 5).map((burst) => {
                      const visibleParticipants = burst.participantAddresses.slice(
                        0,
                        maximumEvidenceLinks,
                      );
                      const visibleTransactions = burst.transactionHashes.slice(
                        0,
                        maximumEvidenceLinks,
                      );
                      const omittedParticipants =
                        burst.participantAddresses.length -
                        visibleParticipants.length;
                      const omittedTransactions =
                        burst.transactionHashes.length -
                        visibleTransactions.length;
                      return (
                        <article
                          className={styles.traceResult}
                          key={burst.blockNumber}
                        >
                          <header>
                            <strong>Slot {burst.blockNumber}</strong>
                            <span>
                              {burst.participantAddresses.length} first-observed
                              buyers · {formatUsd(burst.reportedBuyVolumeUsd)}{" "}
                              reported buy volume
                            </span>
                          </header>
                          <small>
                            {formatTime(burst.firstObservedAt)} –{" "}
                            {formatTime(burst.lastObservedAt)}
                          </small>
                          <div className={styles.evidenceLinks}>
                            {visibleParticipants.map((address) => (
                              <a
                                key={address}
                                href={`https://solscan.io/account/${encodeURIComponent(address)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {shortAddress(address)}
                              </a>
                            ))}
                            {visibleTransactions.map((hash) => (
                              <a
                                key={hash}
                                href={`https://solscan.io/tx/${encodeURIComponent(hash)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Transaction
                              </a>
                            ))}
                          </div>
                          {(omittedParticipants > 0 ||
                            omittedTransactions > 0) && (
                            <small>
                              Showing {visibleParticipants.length} of{" "}
                              {burst.participantAddresses.length} participant
                              links and {visibleTransactions.length} of{" "}
                              {burst.transactionHashes.length} transaction links.
                            </small>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="intelligence-block">
                <header className={styles.participantHeader}>
                  <div>
                    <h3>Explore the addresses behind the trades</h3>
                    <p>Choose an address to see its trades and how the result was calculated. An address may represent a wallet or a trading service.</p>
                  </div>
                  <label className={styles.sortControl}>
                    <span>Sort addresses</span>
                    <select
                      value={sort}
                      onChange={(event) => {
                        if (isParticipantSort(event.target.value))
                          setSort(event.target.value);
                      }}
                    >
                      <option value="entry">First observed entry</option>
                      <option value="outcome_desc">Highest sample result</option>
                      <option value="outcome_asc">Lowest sample result</option>
                      <option value="realized_desc">Largest gain on matched sales</option>
                    </select>
                  </label>
                  <span>{filteredParticipants.length} addresses</span>
                </header>
                <div className="market-table-scroll">
                  <table className={styles.participantTable}>
                    <thead>
                      <tr>
                        <th>Address</th>
                        <th>Buy / sell events</th>
                        <th>Gain / loss on matched sales</th>
                        <th>Position in this sample</th>
                        <th>Sample result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleParticipants.map((participant) => (
                        <tr key={participant.address}>
                          <td>
                            <button
                              type="button"
                              onClick={() => setSelectedAddress(participant.address)}
                            >
                              {shortAddress(participant.address)}
                            </button>
                            <small>
                              {cohortLabel(participant.cohort)}
                            </small>
                          </td>
                          <td>
                            {participant.buyCount} / {participant.sellCount}
                          </td>
                          <td>
                            {formatUsd(participant.matchedRealizedPnlUsd)}
                            <small>
                              {participant.matchedDisposalCount} sells matched ·{" "}
                              {formatUsd(participant.reportedSellVolumeUsd)}{" "}
                              reported sell volume
                            </small>
                          </td>
                          <td>
                            {positionLabel(participant)}
                          </td>
                          <td>{participant.outcomeUsd !== null ? outcomeLabel(participant) : <button type="button" onClick={() => setSelectedAddress(participant.address)}>Review trades →</button>}</td>
                        </tr>
                      ))}
                      {filteredParticipants.length === 0 && (
                        <tr>
                          <td className={styles.empty} colSpan={5}>
                            No addresses match. Try changing the filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {filteredParticipants.length > 50 && (
                  <p className="intelligence-footnote">
                    Showing 50 of {filteredParticipants.length} addresses. Narrow
                    the cohort or position filters to inspect more.
                  </p>
                )}
              </section>

              {selectedParticipant && (
                <section className={styles.detail} aria-label="Participant transaction evidence">
                  <header className={styles.detailHeader}>
                    <strong>
                      Evidence for {shortAddress(selectedParticipant.address)}
                    </strong>
                    <a
                      href={`https://solscan.io/account/${encodeURIComponent(selectedParticipant.address)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View public address
                    </a>
                  </header>
                  {selectedParticipant.outcomeUsd === null && <p className={styles.scopeNote}>{outcomeLabel(selectedParticipant)}</p>}
                  <div className={styles.calculationGrid}>
                    <div>
                      <span>Reported USD buy volume</span>
                      <strong>
                        {formatUsd(selectedParticipant.reportedBuyVolumeUsd)}
                      </strong>
                    </div>
                    <div>
                      <span>Reported USD sell volume</span>
                      <strong>
                        {formatUsd(selectedParticipant.reportedSellVolumeUsd)}
                      </strong>
                    </div>
                    <div>
                      <span>Gain or loss on matched sales</span>
                      <strong>
                        {formatUsd(selectedParticipant.matchedRealizedPnlUsd)}
                      </strong>
                    </div>
                    <div>
                      <span>Purchase cost of remaining tokens</span>
                      <strong>
                        {formatUsd(selectedParticipant.openCostBasisUsd)}
                      </strong>
                    </div>
                    {selectedParticipant.markValueUsd !== null && <div>
                      <span>Estimated value of remaining tokens</span>
                      {selectedParticipant.markValueUsd !== null && <strong>{formatUsd(selectedParticipant.markValueUsd)}</strong>}
                    </div>}
                    <div>
                      <span>Tokens sold with purchase cost missing</span>
                      <strong>
                        {selectedParticipant.unknownBasisTokenAmount} tokens
                      </strong>
                    </div>
                  </div>
                  <div className={styles.swapList}>
                    {selectedTrades.map((trade) => (
                      <div className={styles.swap} key={trade.id}>
                        <span>{formatTime(trade.occurredAt)}</span>
                        <span>{trade.direction === "buy" ? "Acquired" : "Sold"}</span>
                        <span>
                          {trade.tokenAmount} · {formatUsd(trade.valueUsd)}
                        </span>
                        <div className={styles.evidenceLinks}>
                          {trade.transactionHashes.map((transactionHash, index) => (
                            <a
                              href={`https://solscan.io/tx/${encodeURIComponent(transactionHash)}`}
                              key={transactionHash}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Transaction {index + 1}
                            </a>
                          ))}
                          {trade.poolAddresses.map((poolAddress, index) => (
                            <a
                              href={`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(poolAddress)}`}
                              key={poolAddress}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Pool {index + 1}
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          <section className={styles.detail} aria-label="Data coverage">
            <h3>What this result covers</h3>
            <p className={styles.scopeNote}>Every figure comes from the loaded trades. Here's what we can calculate, and what needs more history.</p>
            <div className={styles.calculationGrid}>
              <div><span>Trade records received</span><strong>{dataset.coverage.providerRecords.toLocaleString()}</strong></div>
              <div><span>Combined trade events used</span><strong>{dataset.coverage.includedRecords.toLocaleString()}</strong></div>
              <div><span>Invalid, anomalous, or future records excluded</span><strong>{dataset.coverage.invalidRecords.toLocaleString()}</strong></div>
              <div><span>Exact duplicate records removed</span><strong>{dataset.coverage.duplicateRecords.toLocaleString()}</strong></div>
              <div><span>Transactions with conflicting flows excluded</span><strong>{dataset.coverage.ambiguousTransactions.toLocaleString()}</strong></div>
              <div><span>Same-second groups with unclear order excluded</span><strong>{dataset.coverage.ambiguousTimestampGroups.toLocaleString()}</strong></div>
            </div>
            <p className={styles.scopeNote}>Records can be combined into one event. Transaction and timestamp counts describe groups, so they aren't additive record totals.</p>
            <div className={styles.calculationGrid}>
              <div><span>Addresses with enough history</span><strong>{snapshot.cohorts.find(group => group.cohort === "all")?.knownOutcomeCount ?? 0} / {snapshot.participants.length}</strong></div>
              <div><span>Addresses missing purchase costs</span><strong>{snapshot.participants.filter(item => Number(item.unknownBasisTokenAmount) > 0).length}</strong></div>
              <div><span>Open positions missing a price at this time</span><strong>{snapshot.participants.filter(item => Number(item.openTokenAmount) > 0 && item.markValueUsd === null).length}</strong></div>
            </div>
            <p className={styles.scopeNote}>Missing purchase costs: load older trades or trace incoming transfers. Transfers can explain where tokens came from, but won't establish their purchase cost. Missing price: move to a later timeline point with a recorded price. These two groups can overlap.</p>
          </section>
          <details className={styles.disclosure}>
            <summary>About this data and how we calculate results</summary>
            <p>These results use the trades loaded here. Earlier purchases, transfers, fees, and activity in other wallets can change the full picture. We leave results unavailable when a purchase cost or price is missing.</p>
            <p>
            CoinGecko returned {dataset.coverage.providerRecords} token-trade
            records across {dataset.coverage.poolCount} observed
            pools; these were normalized into {dataset.coverage.includedRecords}{" "}
            address-time events. {dataset.coverage.invalidRecords} invalid
            records and{" "}
            {dataset.coverage.duplicateRecords} exact duplicates were discarded;{" "}
            {dataset.coverage.ambiguousTransactions} multi-leg transaction
            groups and {dataset.coverage.ambiguousTimestampGroups} same-second
            mixed-direction address groups were excluded because their ordering
            cannot be established.             The sample processor is capped at{" "}
            {dataset.coverage.requestedTradeLimit} provider trade records
            {dataset.coverage.sampleLimitReached
              ? " and that cap was reached"
              : ""}
            . Older pages are fetched sequentially from the provider cursor.
            Outcomes at earlier timeline points use the latest eligible
            token-wide hourly close, or a clearly identified selected-pool
            mark. No future mark is carried backward.{" "}
            {dataset.coverage.markHistoryStatus === "unavailable" &&
              "CoinGecko returned no token-wide hourly marks; positions without an eligible selected-pool mark remain unvalued. "}
            {dataset.coverage.candleRecords} token-wide hourly candles are
            available ({dataset.coverage.invalidCandleRecords} invalid and{" "}
            {dataset.coverage.duplicateCandleRecords} duplicate candle rows
            skipped). The comparison anchor is the largest positive one-hour
            candle return in that candle history, not
            a provider-defined trending event. Earlier acquisitions beyond
            these recent trades, transfers, fees, and linked addresses are not
            reconstructed. Results describe observed public addresses—not
            people—and are not complete wallet P&amp;L.
            </p>
          </details>
        </div>
      )}
    </section>
  );
}
