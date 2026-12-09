# Participant outcomes: method and evidence

This note documents the `/brief` and Markets participant-outcomes research
view. It is a bounded, cursor-paginated sample, not a launch reconstruction or
complete wallet P&amp;L.

## Data collected

The reader selects a trending Solana pool to identify the token under review.
Moneta then requests:

- the selected pool's identity, base token, and last-trade mark;
- up to four cursor pages of 300 trades involving that token across Solana
  pools (up to 1,200 initial records); if an older-page request fails, the
  successful records and retry cursor are retained;
- up to 100 hourly token OHLCV candles used for time-safe marks and the price
  event comparison.

Readers can request older trade pages using the provider's opaque cursor.
Loading is sequential and user-triggered, in batches of at most 100 pages; a
batch stops early once a valid first observed acquisition before the selected
price move is included. Loading also stops on an empty page, missing or
repeated cursor, provider error, or the 30,000-record processing cap. Cursor
progress and raw pages live only in the current page session and are not
persisted or shared. The response exposes the loaded record and event counts,
observed pools, event-side participant coverage, candle count, invalid rows,
exact duplicates, mixed-flow transactions, same-second ordering ambiguities,
and invalid or duplicate candle rows.
When the provider supplies a block number (Solana slot), Moneta also reports
how many trade rows include it; rows without a slot are not used in same-slot
analysis.

## Address and event definitions

The grouping key is CoinGecko's `tx_from_address`. It is an observed
transaction-origin address, not a verified buyer, account owner, beneficial
owner, or human identity. Aggregators, smart contracts, custody, and multiple
wallets can break the relationship between this address and a person. Moneta
does not link addresses.

The analyzed asset is the base token of the selected pool. A token trade is an
observed acquisition when the base token is the trade's `to_token_address`;
it is a disposal when it is the `from_token_address`. Token-wide trade rows
from other Solana pools are included, so the selected pool is a token-selection
starting point, not the boundary of the trade sample.

Flagged anomalous trades and trades dated after retrieval are excluded and
counted as invalid records. Completed candles must end by retrieval time.
Conflicting open or close prices for the same hourly timestamp are excluded
instead of choosing a price based on response order; these rows count as invalid
candles. Identical candle repeats count as duplicates.

Exact duplicate provider rows are removed. Distinct rows with the same
transaction signature and same address, timestamp, and direction are
combined, including their token amounts and USD volumes. If one signature
contains conflicting directions, addresses, timestamps, or reported Solana
slots, that transaction group is excluded to avoid counting routed
intermediate legs as separate participant outcomes. For one address with
opposing directions in the same provider timestamp, all events at that
address-time are excluded because the provider response does not establish
their order. Same-direction events in that second are combined into one
weighted sample event.

## Price event and entry groups

Moneta finds the largest positive return among the available, completed hourly
token candles that end no later than the last included trade. Each hourly
return is `(close - open) / open`. The event anchor is the candle with the
largest positive return; it is a reproducible price-move proxy, not a claim
that the token began trending, launched, or reached a causal threshold.

An address's entry group is based on its first observed acquisition in the
bounded token-trade sample:

- **Before move:** first acquisition is before the selected candle begins.
- **During move hour:** first acquisition is within the selected candle.
- **After move:** first acquisition is at or after the candle completion.
- **Entry unresolved:** the sample contains a sale but no acquisition.
- **No positive hourly event:** a first acquisition exists, but available
  candles provide no eligible positive hourly return.

This is not a launch cohort. Until the loaded trade sample contains first
observed acquisitions on both sides of the event, Moneta labels the comparison
incomplete and warns against interpreting a missing cohort as a measured
outcome. The UI can request older pages when pre-event acquisitions are absent.
The hourly history is bounded, so the largest move in that history may not be
the largest move in the asset's lifetime.

## Outcome calculation

1. Normalize accepted token activity into chronological
   address-time-direction events. When timestamps tie, same-direction events
   are combined; ambiguous opposing flows are excluded.
2. Process each observed address's acquisitions and disposals with FIFO cost
   basis, using the provider's USD volume for each event. No network or trading
   fees are deducted.
3. Match a sale only against acquisitions for that address and token present
   in this recent sample. A sale exceeding observed FIFO inventory retains an
   unmatched quantity and unknown basis; it is not assigned a zero-cost basis.
4. Value remaining sample quantity at the latest eligible token-wide hourly
   close. If no such close is available, a selected-pool last-trade mark may be
   used only at or after its reported timestamp; the UI identifies that
   narrower source. A mark observed after the selected timeline point is never
   carried backward.
5. A combined observed outcome is matched FIFO realized P&amp;L plus marked
   remaining exposure less its remaining observed basis. It is not calculable
   when any sale has unmatched basis or an open sample position has no
   eligible mark; the UI identifies the missing input rather than substituting
   zero.
6. Provider-reported USD buy and sell volumes remain visible even when
   outcome is not calculable. These are trade-volume estimates, not
   user-specific cash flows. Sell volume is never treated as profit when
   sample cost basis is missing; the UI identifies unmatched token quantity
   and the reason a combined outcome cannot be calculated.
7. Cohort medians use only addresses with calculable combined outcomes; the UI
   shows that count beside the cohort size. Positive-gain concentration is
   the share of positive matched realized gains attributable to the top 10%
   of addresses with positive matched gains, rounded up to at least one.

The participant table can be sorted by first observed entry, highest or lowest
calculable sample outcome, or highest matched realized gain. This helps inspect
the records behind the summary without treating the sorted sample as a full
rank of all token holders.

## Transfer provenance and same-slot signals

For unresolved sample cost basis, the reader can request an on-demand scan of
up to 10 addresses with the highest reported sell volume at the selected
timeline point. CoinGecko Onchain wallet-transfer pages are filtered to
incoming transfers of the exact token mint, received strictly before each
address's first observed sale. Transfers with the same provider timestamp as
the sale are excluded because their ordering cannot be established. The scan
reads at most two 100-record pages per target. For up to 10 unique direct
senders it checks at most two pages of earlier incoming transfers of the same
mint, creating at most one upstream hop. Page counts, provider failures, and
whether more history remains are shown; transfer coverage is not presented as
complete when older pages are unscanned. The interface shows the 20 most
recent matching transfers per target and the 20 candidate source links with
the most associated participant addresses; omitted counts are displayed.
Identical provider transfer-page requests are cached for 60 seconds to reduce
repeat scans without changing the historical transfer evidence.

Repeated direct senders and repeated one-hop upstream senders are labeled
**candidate shared-source links**. A transfer path is evidence that tokens
moved between addresses, not proof of shared ownership, coordinated intent,
or that the same fungible units were forwarded. These paths do not supply a
recipient's acquisition cost and do not change FIFO outcomes. The underlying
transfer transactions link to Solscan. To keep evidence lists readable, each
source cluster shows at most 10 transaction links and 10 intermediary
addresses, with omissions disclosed.

The same-slot panel groups addresses whose first observed buy up to the
selected timeline point falls in the same provider-reported Solana slot. A
candidate requires at least three distinct addresses. This is a
**bundle-like timing signal only**: the provider response contains no
authoritative Jito bundle identifier, and same-slot activity does not prove a
bundle, common control, or coordination. The panel links each observed
address and transaction and reports slot-data coverage. Each burst displays at
most 10 participant links and 10 transaction links, with omitted counts shown.

## What this does not establish

This is not complete realized or unrealized P&amp;L for a person. The loaded
provider pages do not reconstruct earlier activity outside the current
30,000-record cap, complete transfer history, wallet balances, fees, address
ownership, or full token history. The bounded provenance scan is separate
from the FIFO calculation and cannot establish historical cost basis. Cursor
progress is lost on reload, and the sample is not a persistent historical
index. The observed remaining quantity can therefore differ from an actual
wallet balance. A provider mark and a pool's reported volume are not
executable prices or proof of liquidity available to a participant.

The interface reports descriptive sample results only. It does not infer that
later participants were exits for earlier participants, that price movements
were caused by specific traders, or that an address represents a person. Any
published conclusion must preserve these boundaries and link to the public
transaction evidence.

## Source and implementation

Source: CoinGecko Onchain pool details, token trades, and token hourly OHLCV,
retrieved through Moneta's server-side integration. Transfer provenance uses
the provider's wallet-transfer endpoint and is requested on demand. Older
trade pages use the provider cursor without interpreting or exposing it as
transaction evidence. Public transaction references link to Solscan; pool
references link to GeckoTerminal. The deterministic calculation is versioned as
`token-sample-fifo-v3`. Provider access, endpoint fields, response order, and
historical coverage can vary by plan and deployment.

The implementation is in
[`participant-outcomes.ts`](../src/lib/participant-outcomes.ts) and
[`participant-provenance.ts`](../src/lib/participant-provenance.ts), with
focused coverage in
[`participant-outcomes.test.ts`](../tests/participant-outcomes.test.ts) and
[`participant-provenance.test.ts`](../tests/participant-provenance.test.ts).
