# Participant outcomes research

The public `/brief` page and the Markets workspace now lead with a participant
outcomes prototype. Readers choose a CoinGecko trending Solana pool to identify
the token, move through cursor-paginated token-wide swap records, compare
first-observed buyers before/during/after the largest eligible hourly price
move, filter by observed position and size, sort addresses by outcome, and
inspect public transaction and pool evidence.

The underlying calculation and limitations are specified in
[Participant outcomes methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md).
In brief, up to 30,000 provider trade records across observed pools can be
loaded in controlled batches and normalized into address-time events;
acquisitions and disposals are FIFO-matched within that bounded, in-session
sample; remaining observed exposure is marked with a token-wide hourly close
completed by the selected time or an identified selected-pool last-trade mark.
Cross-event comparisons are incomplete until observed first acquisitions
exist on both sides of the measured move. Ambiguous routed transactions,
unknown basis, missing marks, and invalid provider records remain explicit.

This view does not identify people, link addresses, infer that later buyers
were exits for earlier participants, or provide complete realized P&amp;L.
Public transaction references link to Solscan and pool context links to
GeckoTerminal. No wallet holdings or private workspace details are placed in
shared links.

## Status

The prototype is implemented in the repository and covered by deterministic
unit tests. Provider plan access, data quality, historical range, and
production deployment must be verified for the target environment before a
demo or public finding. The prior story-and-liquidity reading remains available
as market context, but it is no longer Moneta's product thesis.
