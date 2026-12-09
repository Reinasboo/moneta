# Financial methodology

This document states which calculations exist and what they do not establish.
Moneta is not an accounting, tax, investment, or audit service.

## Implemented calculation primitives

- **Spot valuation:** quantity × price using decimal-string arithmetic. The
  result carries currency, valuation time, quote observation time, source,
  confidence when available, and calculation version. Invalid, future-dated,
  mismatched, or missing inputs produce an unavailable result.
- **Reporting-currency conversion:** USD source values are multiplied by a
  Frankfurter reference rate for display. The source amount and denomination
  are preserved. Rates are daily reference data, not an executable FX price.
- **Portfolio snapshot:** latest imported balance snapshot per active wallet;
  valued holdings are summed while unpriced holdings, missing wallet imports,
  and incomplete coverage remain visible.
- **FIFO lot matching primitive:** events are ordered by timestamp and explicit
  sequence; only same-asset/same-currency lots are matched. Incomplete
  acquisition history remains incomplete rather than assuming zero basis.
- **Transfer candidate matching:** requires workspace, network, asset,
  quantity, direction, different wallets, and a bounded time window. A
  candidate is not an approved transfer.
- **Operating flow treatment:** internal transfers are excluded from
  income/expense totals; unknown classifications require review.

## Provider-reported measures

CoinGecko wallet PnL is stored/displayed as provider-reported data. Its
methodology is not interchangeable with Moneta's FIFO calculation and it must
not be described as Moneta-calculated or audited PnL. Provider prices and
wallet values do not prove executable liquidity or ownership.

## Policies and assumptions

- FIFO is an initial Moneta cost-basis policy, not tax advice and not
  necessarily appropriate in every jurisdiction.
- Acquisition `totalCost` must include acquisition fees for the FIFO primitive;
  disposal fees reduce proceeds.
- Rewards, airdrops, liquidity events, NFTs, spam tokens, and unknown event
  types do not receive invented cost basis or financial treatment.
- A reporting-currency conversion is not a realized FX gain/loss and does not
  change the original source amount.
- Missing, stale, conflicting, or out-of-coverage evidence is never silently
  treated as zero.

## Persisted workflow boundary

Wallet imports persist snapshots and financial events with provider evidence
and coverage metadata. Classification reviews and report snapshots persist
separately. This does not yet create a complete transaction ledger or
historical balance series for every wallet and asset type. Imported-value
snapshots must not be used to claim complete historical net worth or
capital-flow-adjusted performance.

See [Valuation methodology](./VALUATION_METHODOLOGY.md),
[Evidence and provenance](./EVIDENCE_AND_PROVENANCE.md),
[Reconciliation rules](./RECONCILIATION_RULES.md), and
[Known limitations](./KNOWN_LIMITATIONS.md).
