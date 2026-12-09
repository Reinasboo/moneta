# Moneta | judge guide

**Track:** Analytics, Data & Media
**Product direction:** Participant outcomes beneath Solana market moves

[Submission brief](./HACKATHON_SUBMISSION.md) ·
[Methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md) ·
[Live application](https://moneta-sand-mu.vercel.app)

## The product in one sentence

**Moneta shows what a market did to the observed addresses participating in
it—not just what its price did.**

A token can rise sharply while many observed entrants lose, hold an unknown
basis, or retain exposure. Moneta reconstructs a bounded distribution of
observed outcomes beneath the price chart and lets a reader inspect the
transactions and calculations behind each result.

## Judge walkthrough

1. **Open Participant Outcomes** at `/brief` or the Markets workspace. Explain
   that the prototype begins with CoinGecko's trending Solana pool sample.
2. **Choose a pool.** Point out its base-token identity, provider mark, and the
   bounded recent swap sample.
3. **Move the timeline.** Compare earlier, middle, and later first-observed
   acquisition cohorts; then filter holders, exits, unresolved basis, or
   smaller/larger observed positions.
4. **Inspect an address.** Open its public transaction evidence and compare the
   displayed swaps with FIFO-matched realized P&amp;L, remaining sample exposure,
   and combined outcome.
5. **Read the coverage statement.** Show the trade count and window, excluded
   rows, unknown-basis handling, hourly mark timestamp, and the limitation that
   an address is not a person.

Do not present a statement such as “later participants became the exit
liquidity” unless a measured dataset and method support that exact claim. A
price chart alone cannot establish participant outcomes or causation.

## How to interpret the numbers

| Interface value | Meaning | Not evidence of |
| --- | --- | --- |
| Before / during / after move | First observed acquisition relative to the largest positive eligible hourly candle return | Entry before/after token launch or the time it began trending |
| Matched realized P&amp;L | FIFO-matched proceeds less observed acquisition basis in the loaded token-wide sample | Full address or person's realized P&amp;L; it excludes fees and unobserved acquisitions |
| Observed position | Sample buys remaining after matched sample sells, marked at a price available by the selected time | Actual on-chain wallet balance or saleable liquidity |
| Median outcome | Median of combined outcomes with sufficient observed basis and mark | A complete outcome for every address; unknown values are excluded and counted |
| Top-decile gain share | Share of positive matched realized gains belonging to the top 10% of observed winners | Concentration across all participants, pools, or venues |

The precise calculation, row filters, cohort definitions, and mark selection
are documented in [Participant outcomes methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md).

## What makes the research useful

- **The unit is participant experience.** It compares entry timing, realized
  matched gains, and observed remaining exposure rather than treating a chart
  as everyone's outcome.
- **The evidence is inspectable.** The interface exposes public addresses and
  transaction references instead of asking the reader to trust generated
  narrative.
- **Unknowns are part of the result.** Missing cost basis is not zero, and
  missing historical marks do not become fabricated values.
- **The method is explicit.** Cohort boundaries, FIFO matching, price timing,
  sample size, and excluded records are visible.

The long-term defensible work is the versioned, reproducible participant
dataset and methodology. The current bounded sample is a first research slice,
not proof that this full data asset already exists.

## Current implementation boundary

The `/brief` route uses the selected pool to identify a token, then requests
the newest 300 token trades across observed Solana pools and token-wide hourly
OHLCV history. Readers can load older cursor pages in sequential batches, up
to a 30,000-record in-session processing cap. Same-direction route fills are
combined; ambiguous multi-direction transactions and same-second opposing
flows are excluded.
It groups transaction-origin addresses and does not infer a person or combine
addresses. Prior acquisitions beyond the provider sample, transfers, fees,
and complete launch history are not reconstructed. Cross-event comparisons
remain incomplete until first observed acquisitions appear on both sides of
the selected move. Pages are not persisted across reloads. Plan availability
and production deployment must be checked before the demo.

Moneta also contains Personal and Business wallet workspaces and finance
workflows. They are platform capabilities, not the central differentiating
claim for this research direction. Wallet-import data is separate from the
public pool sample.

## Trust and operator checklist

- Verify production provider plan access for pool details, token trades, and
  token hourly OHLCV.
- Test `/api/research/outcomes` using a known valid pool and confirm token,
  pool coverage, normalized event count, ambiguity exclusions, mark source,
  price-event time, and transaction references.
- Never describe a public transaction-origin address as a verified person.
- Never share private workspace or wallet data in public research links.
- Check the current deployment and migrations using
  [Operations](./OPERATIONS.md) before the judging session.

Moneta is built for the CoinGecko Solana Longtail Hackathon. This guide
describes current code and its research intent; it does not claim CoinGecko
endorsement or compliance with unpublished judging criteria.
