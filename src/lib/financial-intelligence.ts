export const financialCalculationVersion = "spot-valuation-v1";

type DecimalValue = {
  coefficient: bigint;
  scale: number;
};

export type PriceQuote = {
  assetId: string;
  price: string;
  currency: string;
  source: string;
  observedAt: string;
  confidence?: number;
};

export type ValuationResult =
  | {
      status: "valued";
      assetId: string;
      quantity: string;
      value: string;
      currency: string;
      valuationTimestamp: string;
      priceObservedAt: string;
      priceSource: string;
      confidence: number | null;
      calculationVersion: string;
    }
  | {
      status: "unavailable";
      reason:
        | "invalid_asset_id"
        | "invalid_currency"
        | "invalid_quantity"
        | "missing_price"
        | "asset_mismatch"
        | "currency_mismatch"
        | "invalid_price"
        | "invalid_valuation_timestamp"
        | "price_after_valuation_timestamp"
        | "invalid_price_provenance";
      assetId: string;
      quantity: string;
      currency: string;
      valuationTimestamp: string;
      priceSource?: string;
      priceObservedAt?: string;
      calculationVersion: string;
    };

function parseDecimal(value: string): DecimalValue | null {
  if (value.length > 200 || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;

  const negative = value.startsWith("-");
  const unsigned = negative ? value.slice(1) : value;
  const [whole, fraction = ""] = unsigned.split(".");
  const digits = `${whole}${fraction}`.replace(/^0+(?=\d)/, "");
  const coefficient =
    BigInt(digits || "0") * (negative ? BigInt(-1) : BigInt(1));
  return { coefficient, scale: fraction.length };
}

function normalizeDecimalInput(value: string): string | null {
  const trimmed = value.trim();
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return trimmed;

  const match = /^(-?)(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/.exec(trimmed);
  if (!match) return null;
  const exponent = Number(match[4]);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 200) return null;

  const digits = `${match[2]}${match[3] ?? ""}`;
  const decimalPosition = match[2].length + exponent;
  if (decimalPosition <= 0) {
    return `${match[1]}0.${"0".repeat(-decimalPosition)}${digits}`;
  }
  if (decimalPosition >= digits.length) {
    return `${match[1]}${digits}${"0".repeat(decimalPosition - digits.length)}`;
  }
  return `${match[1]}${digits.slice(0, decimalPosition)}.${digits.slice(decimalPosition)}`;
}

export function multiplyDecimalStrings(
  left: string,
  right: string,
): string | null {
  const normalizedLeft = normalizeDecimalInput(left);
  const normalizedRight = normalizeDecimalInput(right);
  if (!normalizedLeft || !normalizedRight) return null;

  const leftValue = parseDecimal(normalizedLeft);
  const rightValue = parseDecimal(normalizedRight);
  if (!leftValue || !rightValue) return null;
  return multiplyDecimals(leftValue, rightValue);
}

export function sumDecimalStrings(values: readonly string[]): string | null {
  let total: DecimalValue = { coefficient: BigInt(0), scale: 0 };
  for (const value of values) {
    const normalized = normalizeDecimalInput(value);
    const parsed = normalized ? parseDecimal(normalized) : null;
    if (!parsed) return null;
    total = addDecimals(total, parsed);
  }
  return formatDecimal(total);
}

function formatDecimal(value: DecimalValue): string {
  const negative = value.coefficient < BigInt(0);
  const digits = (negative ? -value.coefficient : value.coefficient)
    .toString()
    .padStart(value.scale + 1, "0");
  const whole = value.scale === 0 ? digits : digits.slice(0, -value.scale);
  const fraction =
    value.scale === 0 ? "" : digits.slice(-value.scale).replace(/0+$/, "");
  const normalizedWhole = whole.replace(/^0+(?=\d)/, "");
  const magnitude = fraction
    ? `${normalizedWhole}.${fraction}`
    : normalizedWhole;
  return negative && value.coefficient !== BigInt(0)
    ? `-${magnitude}`
    : magnitude;
}

function multiplyDecimals(left: DecimalValue, right: DecimalValue): string {
  return formatDecimal({
    coefficient: left.coefficient * right.coefficient,
    scale: left.scale + right.scale,
  });
}

function normalizeTimestamp(value: string): string | null {
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

export function valueQuantity(
  assetId: string,
  quantity: string,
  quote: PriceQuote | null,
  currency: string,
  valuationTimestamp: string,
): ValuationResult {
  const normalizedCurrency = currency.trim().toUpperCase();
  const normalizedAssetId = assetId.trim();
  const normalizedValuationTimestamp = normalizeTimestamp(valuationTimestamp);
  const normalizedQuantity = parseDecimal(quantity);
  const unavailable = (
    reason: Extract<ValuationResult, { status: "unavailable" }>["reason"],
    priceSource?: string,
    priceObservedAt?: string,
  ): ValuationResult => ({
    status: "unavailable",
    reason,
    assetId: normalizedAssetId,
    quantity,
    currency: normalizedCurrency,
    valuationTimestamp: normalizedValuationTimestamp ?? valuationTimestamp,
    ...(priceSource ? { priceSource } : {}),
    ...(priceObservedAt ? { priceObservedAt } : {}),
    calculationVersion: financialCalculationVersion,
  });

  if (!normalizedQuantity) return unavailable("invalid_quantity");
  if (!normalizedAssetId) return unavailable("invalid_asset_id");
  if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
    return unavailable("invalid_currency");
  }
  if (!normalizedValuationTimestamp) {
    return unavailable("invalid_valuation_timestamp");
  }
  if (!quote) return unavailable("missing_price");
  if (quote.assetId.trim() !== normalizedAssetId) {
    return unavailable(
      "asset_mismatch",
      quote.source,
      normalizeTimestamp(quote.observedAt) ?? undefined,
    );
  }
  if (quote.currency.trim().toUpperCase() !== normalizedCurrency) {
    return unavailable(
      "currency_mismatch",
      quote.source,
      normalizeTimestamp(quote.observedAt) ?? undefined,
    );
  }

  const price = parseDecimal(quote.price);
  const priceObservedAt = normalizeTimestamp(quote.observedAt);
  if (
    !price ||
    price.coefficient <= BigInt(0) ||
    !quote.source.trim() ||
    !priceObservedAt ||
    (quote.confidence !== undefined &&
      (!Number.isFinite(quote.confidence) ||
        quote.confidence < 0 ||
        quote.confidence > 1))
  ) {
    return unavailable(
      "invalid_price_provenance",
      quote.source,
      priceObservedAt ?? undefined,
    );
  }
  if (Date.parse(priceObservedAt) > Date.parse(normalizedValuationTimestamp)) {
    return unavailable(
      "price_after_valuation_timestamp",
      quote.source,
      priceObservedAt,
    );
  }

  return {
    status: "valued",
    assetId: normalizedAssetId,
    quantity: formatDecimal(normalizedQuantity),
    value: multiplyDecimals(normalizedQuantity, price),
    currency: normalizedCurrency,
    valuationTimestamp: normalizedValuationTimestamp,
    priceObservedAt,
    priceSource: quote.source,
    confidence: quote.confidence ?? null,
    calculationVersion: financialCalculationVersion,
  };
}

export const defaultCostBasisMethod = "fifo" as const;
export const fifoPnlCalculationVersion = "realized-pnl-fifo-v1";

export type CostBasisEvent =
  | {
      kind: "acquisition";
      eventId: string;
      assetId: string;
      quantity: string;
      totalCost: string;
      currency: string;
      occurredAt: string;
      sequence: number;
    }
  | {
      kind: "disposal";
      eventId: string;
      assetId: string;
      quantity: string;
      totalProceeds: string;
      fees?: string;
      currency: string;
      occurredAt: string;
      sequence: number;
    };

export type CostBasisMatch = {
  acquisitionEventId: string;
  quantity: string;
  costBasis: string;
  grossProceeds: string;
  fees: string;
  netProceeds: string;
  realizedPnl: string;
};

export type RealizedPnlResult = {
  method: typeof defaultCostBasisMethod;
  calculationVersion: string;
  eventId: string;
  assetId: string;
  currency: string;
  occurredAt: string;
  quantity: string;
  matchedQuantity: string;
  unmatchedQuantity: string;
  costBasis: string;
  grossProceeds: string;
  fees: string;
  netProceeds: string;
  realizedPnl: string;
  status: "complete" | "insufficient_basis";
  matches: CostBasisMatch[];
};

function powerOfTen(exponent: number): bigint {
  return BigInt(10) ** BigInt(exponent);
}

function alignDecimals(
  left: DecimalValue,
  right: DecimalValue,
): [DecimalValue, DecimalValue] {
  const scale = Math.max(left.scale, right.scale);
  return [
    { coefficient: left.coefficient * powerOfTen(scale - left.scale), scale },
    { coefficient: right.coefficient * powerOfTen(scale - right.scale), scale },
  ];
}

function addDecimals(left: DecimalValue, right: DecimalValue): DecimalValue {
  const [alignedLeft, alignedRight] = alignDecimals(left, right);
  return {
    coefficient: alignedLeft.coefficient + alignedRight.coefficient,
    scale: alignedLeft.scale,
  };
}

function subtractDecimals(
  left: DecimalValue,
  right: DecimalValue,
): DecimalValue {
  const [alignedLeft, alignedRight] = alignDecimals(left, right);
  return {
    coefficient: alignedLeft.coefficient - alignedRight.coefficient,
    scale: alignedLeft.scale,
  };
}

function compareDecimals(left: DecimalValue, right: DecimalValue): number {
  const [alignedLeft, alignedRight] = alignDecimals(left, right);
  if (alignedLeft.coefficient < alignedRight.coefficient) return -1;
  if (alignedLeft.coefficient > alignedRight.coefficient) return 1;
  return 0;
}

function multiplyDivideDecimals(
  amount: DecimalValue,
  part: DecimalValue,
  whole: DecimalValue,
): DecimalValue {
  const precision = 18;
  const numerator =
    amount.coefficient * part.coefficient * powerOfTen(whole.scale + precision);
  const denominator = whole.coefficient * powerOfTen(amount.scale + part.scale);
  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder * BigInt(2) >= denominator) quotient += BigInt(1);
  return { coefficient: quotient, scale: precision };
}

type NormalizedCostBasisEvent = CostBasisEvent & {
  assetId: string;
  currency: string;
  occurredAt: string;
  timestamp: number;
  quantityValue: DecimalValue;
};

type CostBasisLot = {
  eventId: string;
  originalQuantity: DecimalValue;
  remainingQuantity: DecimalValue;
  remainingCost: DecimalValue;
};

export function calculateRealizedPnlFIFO(
  events: readonly CostBasisEvent[],
): RealizedPnlResult[] {
  const eventIds = new Set<string>();
  const normalized: NormalizedCostBasisEvent[] = events.map((event) => {
    const eventId = event.eventId.trim();
    const assetId = event.assetId.trim();
    const currency = event.currency.trim().toUpperCase();
    const occurredAt = normalizeTimestamp(event.occurredAt);
    const quantity = parseDecimal(event.quantity);
    const amount =
      event.kind === "acquisition"
        ? parseDecimal(event.totalCost)
        : parseDecimal(event.totalProceeds);
    const fees =
      event.kind === "disposal"
        ? parseDecimal(event.fees ?? "0")
        : { coefficient: BigInt(0), scale: 0 };

    if (
      !eventId ||
      eventIds.has(eventId) ||
      !assetId ||
      !/^[A-Z]{3}$/.test(currency) ||
      !occurredAt ||
      !Number.isSafeInteger(event.sequence) ||
      event.sequence < 0 ||
      !quantity ||
      quantity.coefficient <= BigInt(0) ||
      !amount ||
      amount.coefficient < BigInt(0) ||
      !fees ||
      fees.coefficient < BigInt(0)
    ) {
      throw new Error(`Cost-basis event ${eventId || "(empty)"} is invalid.`);
    }
    eventIds.add(eventId);
    return {
      ...event,
      eventId,
      assetId,
      currency,
      occurredAt,
      timestamp: Date.parse(occurredAt),
      quantityValue: quantity,
      ...(event.kind === "acquisition"
        ? { totalCost: formatDecimal(amount) }
        : {
            totalProceeds: formatDecimal(amount),
            fees: formatDecimal(fees),
          }),
    };
  });

  const groupKey = (event: NormalizedCostBasisEvent) =>
    JSON.stringify([event.assetId, event.currency]);
  const ordering = (
    left: NormalizedCostBasisEvent,
    right: NormalizedCostBasisEvent,
  ) =>
    left.timestamp - right.timestamp ||
    left.sequence - right.sequence ||
    left.eventId.localeCompare(right.eventId);
  const sequenceKeys = new Set<string>();
  for (const event of normalized) {
    const key = JSON.stringify([
      groupKey(event),
      event.timestamp,
      event.sequence,
    ]);
    if (sequenceKeys.has(key)) {
      throw new Error(
        `Cost-basis events at ${event.occurredAt} need distinct sequence values.`,
      );
    }
    sequenceKeys.add(key);
  }
  normalized.sort(ordering);

  const lotsByIdentity = new Map<string, CostBasisLot[]>();
  const results: RealizedPnlResult[] = [];
  const zero: DecimalValue = { coefficient: BigInt(0), scale: 0 };

  for (const event of normalized) {
    const key = groupKey(event);
    const lots = lotsByIdentity.get(key) ?? [];
    if (event.kind === "acquisition") {
      const totalCost = parseDecimal(event.totalCost);
      if (!totalCost) {
        throw new Error(`Acquisition event ${event.eventId} has invalid cost.`);
      }
      lots.push({
        eventId: event.eventId,
        originalQuantity: event.quantityValue,
        remainingQuantity: event.quantityValue,
        remainingCost: totalCost,
      });
      lotsByIdentity.set(key, lots);
      continue;
    }

    const totalProceeds = parseDecimal(event.totalProceeds);
    const totalFees = parseDecimal(event.fees ?? "0");
    if (!totalProceeds || !totalFees) {
      throw new Error(
        `Disposal event ${event.eventId} has invalid proceeds or fees.`,
      );
    }

    const availableQuantity = lots.reduce(
      (total, lot) => addDecimals(total, lot.remainingQuantity),
      zero,
    );
    const fullyMatched =
      compareDecimals(availableQuantity, event.quantityValue) >= 0;
    let remainingQuantity = event.quantityValue;
    let matchedQuantity = zero;
    let costBasis = zero;
    let grossProceeds = zero;
    let fees = zero;
    const matches: CostBasisMatch[] = [];

    while (remainingQuantity.coefficient > BigInt(0) && lots.length > 0) {
      const lot = lots[0];
      const consumedQuantity =
        compareDecimals(remainingQuantity, lot.remainingQuantity) <= 0
          ? remainingQuantity
          : lot.remainingQuantity;
      const consumesLot =
        compareDecimals(consumedQuantity, lot.remainingQuantity) === 0;
      const allocatedCost = consumesLot
        ? lot.remainingCost
        : multiplyDivideDecimals(
            lot.remainingCost,
            consumedQuantity,
            lot.remainingQuantity,
          );
      const closesDisposal =
        fullyMatched &&
        compareDecimals(consumedQuantity, remainingQuantity) === 0;
      const allocatedProceeds = closesDisposal
        ? subtractDecimals(totalProceeds, grossProceeds)
        : multiplyDivideDecimals(
            totalProceeds,
            consumedQuantity,
            event.quantityValue,
          );
      const allocatedFees = closesDisposal
        ? subtractDecimals(totalFees, fees)
        : multiplyDivideDecimals(
            totalFees,
            consumedQuantity,
            event.quantityValue,
          );
      const netProceeds = subtractDecimals(allocatedProceeds, allocatedFees);
      const realizedPnl = subtractDecimals(netProceeds, allocatedCost);

      matches.push({
        acquisitionEventId: lot.eventId,
        quantity: formatDecimal(consumedQuantity),
        costBasis: formatDecimal(allocatedCost),
        grossProceeds: formatDecimal(allocatedProceeds),
        fees: formatDecimal(allocatedFees),
        netProceeds: formatDecimal(netProceeds),
        realizedPnl: formatDecimal(realizedPnl),
      });
      matchedQuantity = addDecimals(matchedQuantity, consumedQuantity);
      costBasis = addDecimals(costBasis, allocatedCost);
      grossProceeds = addDecimals(grossProceeds, allocatedProceeds);
      fees = addDecimals(fees, allocatedFees);
      lot.remainingQuantity = subtractDecimals(
        lot.remainingQuantity,
        consumedQuantity,
      );
      lot.remainingCost = subtractDecimals(lot.remainingCost, allocatedCost);
      remainingQuantity = subtractDecimals(remainingQuantity, consumedQuantity);
      if (lot.remainingQuantity.coefficient === BigInt(0)) lots.shift();
    }

    const netProceeds = subtractDecimals(grossProceeds, fees);
    results.push({
      method: defaultCostBasisMethod,
      calculationVersion: fifoPnlCalculationVersion,
      eventId: event.eventId,
      assetId: event.assetId,
      currency: event.currency,
      occurredAt: event.occurredAt,
      quantity: formatDecimal(event.quantityValue),
      matchedQuantity: formatDecimal(matchedQuantity),
      unmatchedQuantity: formatDecimal(remainingQuantity),
      costBasis: formatDecimal(costBasis),
      grossProceeds: formatDecimal(grossProceeds),
      fees: formatDecimal(fees),
      netProceeds: formatDecimal(netProceeds),
      realizedPnl: formatDecimal(subtractDecimals(netProceeds, costBasis)),
      status:
        remainingQuantity.coefficient === BigInt(0)
          ? "complete"
          : "insufficient_basis",
      matches,
    });
  }

  return results;
}

export type FinancialClassification =
  | "income"
  | "expense"
  | "trade"
  | "internal_transfer"
  | "fee"
  | "reward"
  | "airdrop"
  | "liquidity"
  | "nft"
  | "unclassified";

export function operatingFlowTreatment(
  classification: FinancialClassification,
): "include" | "exclude" | "review_required" {
  if (classification === "income" || classification === "expense") {
    return "include";
  }
  if (classification === "internal_transfer") return "exclude";
  return "review_required";
}

export type HoldingInput = {
  assetId: string;
  quantity: string;
  price: PriceQuote | null;
};
export type PortfolioSnapshot = {
  status: "complete" | "partial";
  currency: string;
  totalValue: string;
  holdings: Array<{
    assetId: string;
    quantity: string;
    value: string | null;
    status: "valued" | "unavailable";
    reason?: string;
  }>;
  calculationVersion: string;
};

/** Deterministic, provenance-preserving portfolio aggregation used by both products. */
export function calculatePortfolioSnapshot(
  holdings: readonly HoldingInput[],
  currency: string,
  valuationTimestamp: string,
): PortfolioSnapshot {
  const values: PortfolioSnapshot["holdings"] = [];
  let total: DecimalValue = { coefficient: BigInt(0), scale: 0 };
  let partial = false;
  for (const holding of holdings) {
    const result = valueQuantity(
      holding.assetId,
      holding.quantity,
      holding.price,
      currency,
      valuationTimestamp,
    );
    if (result.status === "unavailable") {
      partial = true;
      values.push({
        assetId: result.assetId,
        quantity: result.quantity,
        value: null,
        status: "unavailable",
        reason: result.reason,
      });
      continue;
    }
    const amount = parseDecimal(result.value);
    if (!amount) {
      partial = true;
      values.push({
        assetId: result.assetId,
        quantity: result.quantity,
        value: null,
        status: "unavailable",
        reason: "invalid_price",
      });
      continue;
    }
    total = addDecimals(total, amount);
    values.push({
      assetId: result.assetId,
      quantity: result.quantity,
      value: result.value,
      status: "valued",
    });
  }
  return {
    status: partial ? "partial" : "complete",
    currency: currency.trim().toUpperCase(),
    totalValue: formatDecimal(total),
    holdings: values,
    calculationVersion: `${financialCalculationVersion}+portfolio-v1`,
  };
}

export function createEventIdempotencyKey(
  network: string,
  transactionHash: string,
  eventIndex: number,
): string | null {
  const normalizedNetwork = network.trim().toLowerCase();
  const normalizedHash = transactionHash.trim();
  if (
    !normalizedNetwork ||
    !normalizedHash ||
    !Number.isSafeInteger(eventIndex) ||
    eventIndex < 0
  ) {
    return null;
  }
  return JSON.stringify([normalizedNetwork, normalizedHash, eventIndex]);
}

export type TransferMovement = {
  eventId: string;
  workspaceId: string;
  walletId: string;
  network: string;
  assetId: string;
  quantity: string;
  direction: "in" | "out";
  occurredAt: string;
};

export type TransferCandidate = {
  outgoingEventId: string;
  incomingEventId: string;
  timeDifferenceMs: number;
  evidence: readonly [
    "same_workspace",
    "different_wallets",
    "same_network",
    "same_asset",
    "equal_quantity",
    "within_time_window",
    "opposite_directions",
  ];
  status: "suggested";
};

export function findTransferCandidates(
  movements: readonly TransferMovement[],
  maxTimeDifferenceMs: number,
): TransferCandidate[] {
  if (!Number.isFinite(maxTimeDifferenceMs) || maxTimeDifferenceMs < 0) {
    throw new Error("The transfer matching time window must be non-negative.");
  }

  const eventIds = new Set<string>();
  const normalized = movements.map((movement) => {
    if (!movement.eventId.trim() || eventIds.has(movement.eventId)) {
      throw new Error(
        "Transfer movement event IDs must be unique and non-empty.",
      );
    }
    eventIds.add(movement.eventId);

    const quantity = parseDecimal(movement.quantity);
    const occurredAt = Date.parse(movement.occurredAt);
    if (
      !movement.workspaceId.trim() ||
      !movement.walletId.trim() ||
      !movement.network.trim() ||
      !movement.assetId.trim() ||
      !quantity ||
      quantity.coefficient <= BigInt(0) ||
      !Number.isFinite(occurredAt)
    ) {
      throw new Error(
        `Transfer movement ${movement.eventId} is incomplete or invalid.`,
      );
    }

    return {
      ...movement,
      network: movement.network.trim().toLowerCase(),
      quantity: formatDecimal(quantity),
      occurredAt,
    };
  });

  const incomingByIdentity = new Map<string, (typeof normalized)[number][]>();
  const identityFor = (movement: (typeof normalized)[number]) =>
    JSON.stringify([
      movement.workspaceId,
      movement.network,
      movement.assetId,
      movement.quantity,
    ]);

  for (const movement of normalized) {
    if (movement.direction !== "in") continue;
    const identity = identityFor(movement);
    const group = incomingByIdentity.get(identity) ?? [];
    group.push(movement);
    incomingByIdentity.set(identity, group);
  }

  const candidates: TransferCandidate[] = [];
  for (const outgoing of normalized) {
    if (outgoing.direction !== "out") continue;
    const possibleMatches = incomingByIdentity.get(identityFor(outgoing)) ?? [];
    for (const incoming of possibleMatches) {
      if (incoming.walletId === outgoing.walletId) continue;
      const timeDifferenceMs = Math.abs(
        incoming.occurredAt - outgoing.occurredAt,
      );
      if (timeDifferenceMs > maxTimeDifferenceMs) continue;

      candidates.push({
        outgoingEventId: outgoing.eventId,
        incomingEventId: incoming.eventId,
        timeDifferenceMs,
        evidence: [
          "same_workspace",
          "different_wallets",
          "same_network",
          "same_asset",
          "equal_quantity",
          "within_time_window",
          "opposite_directions",
        ],
        status: "suggested",
      });
    }
  }

  return candidates.sort(
    (left, right) =>
      left.timeDifferenceMs - right.timeDifferenceMs ||
      left.outgoingEventId.localeCompare(right.outgoingEventId) ||
      left.incomingEventId.localeCompare(right.incomingEventId),
  );
}
