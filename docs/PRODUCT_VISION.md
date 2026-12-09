# Moneta product vision

## North star

**Moneta shows what a market did to the people participating in it.**

A price chart gives everyone the same line. Moneta reconstructs the
distribution of observed participant outcomes beneath that line: when public
addresses first entered the available sample, what they bought and sold, what
positions remain visible, and how much of the measured gain is concentrated.

The product reports observed addresses, not identified people. It makes claims
only when transaction records and calculation inputs support them.

## The problem

Market charts describe price, not participant experience. A large price rise
does not tell a reader whether observed buyers benefited, whether measured
gains accrued to a few addresses, or whether later observed buyers still hold
exposure. Wallet explorers expose transactions but leave readers to assemble
cohorts and reconcile incomplete cost basis themselves.

Moneta connects market identity and price context from CoinGecko with
transaction-indexing data, then makes each cohort definition, calculation,
source record, observation time, and coverage gap inspectable.

## First product slice

The public participant-outcomes research view currently:

1. Offers trending Solana liquidity pools from CoinGecko as a way to select a
   token for analysis.
2. Requests the provider's newest 300-trade page for that token across
   observed Solana pools, plus token-wide hourly candles. Readers can
   sequentially load older cursor pages in bounded batches.
3. Anchors entry comparisons to the largest positive hourly candle return
   completed before the latest included trade. Addresses are grouped by their
   first observed acquisition before, during, or after that measured hour.
   The move is a reproducible proxy, not a claim about token launch or when it
   began trending. Addresses with sales but no observed acquisition stay in
   an unresolved-entry group.
4. Moves through the returned swaps. Each point shows only records up to that
   point. Remaining observed positions use the latest hourly candle completed
   by the selected time, or a pool-detail mark whose last-trade timestamp is
   no later than that point; a future price is never carried backward.
5. Normalizes token-wide trade rows into address-time events, combines
   same-direction route fills, and excludes conflicting or unordered flows.
   It matches observed acquisitions and disposals within the bounded sample
   using FIFO. Users can sort by outcome, compare entry groups and observed
   positions, then inspect transaction and pool evidence.

“Outcome” means the sample-matched realized result plus marked remaining
exposure when the required basis and price are available. Unknown-basis sales
are excluded from that address's combined outcome and shown as unknown—not as
zero. The interface loads older provider pages only when requested, up to a
30,000-record processing limit; it does not persist a historical index. A
cross-event comparison is explicitly incomplete until observed first
acquisitions exist on both sides of the measured move.

## What Moneta is building toward

The central screen is a living map of participant outcomes. A researcher
should be able to move through a market's history and see cohorts enter,
accumulate, sell, and retain exposure. A journalist should be able to publish a
measured finding with its method and evidence. A holder should be able to
compare their own observed activity with a relevant cohort only when wallet
ownership and matching evidence are explicit.

Longer-term research dimensions include:

- earlier entrants versus buyers arriving after a measured market event;
- smaller versus larger positions, with thresholds and denominators shown;
- participants who exited versus those whose observed positions remain open;
- multiple pools and venues for the same asset;
- a user's imported activity compared with a public cohort, without exposing
  private workspace data in shared research.

## Defensibility

The durable work is the reconstructed, time-indexed dataset and the
methodology—not the visual interface. Moneta should preserve raw evidence,
normalization versions, cohort boundaries, address-level outcomes, unmatched
basis, and data coverage so that results can be reproduced and challenged.
Public addresses must never be treated as proof of unique people or common
control.

## Product principles

1. **Evidence before assertion.** Every reported result traces to source records
   and a deterministic calculation.
2. **Unknown stays unknown.** Missing history, cost basis, price, or attribution
   is explicit and is never represented as zero.
3. **No look-ahead.** A historical outcome may only use a market mark observed
   at or before that time.
4. **Observed addresses are not people.** No identity or common ownership is
   inferred from wallet activity.
5. **Sample scope is visible.** A bounded recent token-trade sample is not a launch ledger,
   all-venue history, or complete participant P&amp;L.
6. **Market context is not execution advice.** A provider mark or pool quote is
   not a guaranteed sale price.
7. **Models do not calculate outcomes.** Financial claims come from
   deterministic code; AI may explain evidence but may not invent it.

## Existing platform capabilities

Moneta already has Personal and Business workspaces, public-wallet imports,
finance review, reporting, alerts, and a grounded assistant. These are useful
platform foundations and can support later participant research. They are not
the product's differentiating thesis and must not be used to imply that the
current token-trade prototype reconstructs complete wallet histories.

## Roadmap boundary

The first slice is deliberately bounded. The next research milestones are
historical backfill and coverage measurement, transaction reconciliation
across pools, validated price-event cohorts, reproducible exports, and
carefully authorized comparison with a user's own observed activity. Each
milestone requires verified data coverage and a published methodology before
its claims appear in the interface.

See [Participant outcomes methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md),
[Product requirements](./PRODUCT_REQUIREMENTS.md), and
[Known limitations](./KNOWN_LIMITATIONS.md).
