# Evidence and provenance

Moneta distinguishes evidence from interpretation. Financial values are
meaningful only with enough context to tell where they came from, when they
were observed, and whether the available data is complete.

## Evidence classes

| Evidence | Source | Important caveat |
| --- | --- | --- |
| Market prices, global context, search, history | CoinGecko | Provider quote; not an executable price or guaranteed liquidity |
| Public token trades and hourly market marks | CoinGecko Onchain | Cursor-paginated, user-loaded sample capped at 30,000 in-session records across observed Solana pools; pages are not persisted; transaction-origin addresses are not verified people or owners |
| Wallet balances, supported trades/transfers, provider PnL | CoinGecko wallet endpoints | Provider-supported coverage only; PnL remains provider-reported |
| Optional native Solana activity | Helius | Optional provider; absence/failure leaves native activity coverage incomplete |
| FX conversion | Frankfurter | Daily reference rate; source USD value remains unchanged |
| User classification/review | Authorized workspace member | Human assertion with actor/reason; not chain verification |
| AI explanation | Configured AI provider plus authorized evidence | Prose is not itself a financial source or calculation |

## Required context for a financial claim

Where applicable, show or retain:

- provider/source and endpoint or source-record identifier;
- provider observation time and Moneta retrieval time;
- asset identifier, network, amount, and currency;
- import coverage, requested window/page, and missing providers;
- participant cohort boundary, sampled pool, included/excluded trades, and any
  unresolved acquisition basis or unavailable historical mark;
- calculation/methodology version and its input evidence;
- whether the value is provider-reported, calculated, user-reviewed, or
  converted for display;
- limitations and unresolved classifications.

## Wallet snapshots and imports

Wallet import persists a snapshot with observation time and coverage metadata.
The finance view selects the latest snapshot for each active registered
wallet. A partial import can still contain useful holdings; the UI and report
must preserve its partial status. The persisted snapshot is not a complete
historical balance series.

Imported financial events preserve provider raw data/evidence and stable
provider identifiers where available. Human classification decisions are
stored separately from the original provider event. This separation allows a
review to be changed without rewriting the underlying observation.

## Reporting and calculations

Reports retain a source snapshot and methodology version. Currency conversion
is a presentation step using a dated reference rate; it must not overwrite
provider USD evidence. A missing rate, price, or source record should result
in an explicit unavailable/partial state, never a fabricated zero.

Investigations store the question, findings, evidence manifest, calculations,
and limitations. An investigation can state that market context was retrieved;
it must not imply that the market caused a wallet change without supporting
evidence.

Participant-outcomes results are a separate public-market calculation. Their
sample-matched FIFO results must not be conflated with imported wallet PnL or a
person's complete financial outcome. See
[Participant outcomes methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md).

## AI answer discipline

Workspace facts must come from authorized tool results. The model may explain
those results but must not add unsupported figures, dates, assets, sources, or
causal claims. If evidence is stale, incomplete, contradictory, or out of
scope, the answer should state the limitation or decline the conclusion.

See [Financial methodology](./FINANCIAL_METHODOLOGY.md),
[AI architecture](./AI_AGENT_ARCHITECTURE.md), and
[Known limitations](./KNOWN_LIMITATIONS.md).
