# Financial methodology status

The financial engine is intentionally conservative until Moneta's accounting policies are explicitly chosen and supported by source data.

## Implemented primitives

- Spot valuation uses exact decimal-string multiplication and records the reporting currency, valuation timestamp, quote timestamp, source, confidence when supplied, and calculation version.
- A missing price, currency mismatch, invalid provenance, or quote timestamp later than the requested valuation time produces an explicit unavailable result. No currency conversion or stale-price tolerance is invented.
- Realized PnL has a deterministic FIFO lot-matching primitive. Events are ordered by timestamp and explicit sequence, lots are matched only within the same asset and currency, and proceeds/fees are allocated proportionally with 18-decimal precision. Insufficient acquisition history is returned as an incomplete result, never treated as zero basis.
- Internal transfers are excluded from operating income/expense totals. Unclassified events require review rather than being assigned a financial meaning.
- Transfer matching returns suggestions only, requiring same workspace, different wallets, network, asset, exact quantity and a caller-supplied time window. It does not confirm the match or alter accounting totals.
- Stable network/transaction/event-index keys are available for idempotent event ingestion. Records without a transaction identity remain without a key rather than receiving a fabricated one.

## Current calculation policy and limits

FIFO is the initial Moneta cost-basis policy; it is a product default, not tax or accounting advice, and may not meet a user's jurisdictional requirements. Acquisition `totalCost` must already include acquisition fees. Disposal fees reduce proceeds. Rewards, airdrops, liquidity events, NFTs and unknown classifications do not receive invented cost basis or financial treatment; they require explicit classification and supporting data. Portfolio snapshots now aggregate valued holdings and preserve partial states when one or more prices are unavailable. Full realised/unrealised statement persistence still depends on wallet event ingestion.

The calculation primitives are pure and reproducible. Workspace migrations now persist alerts, investigations, report snapshots, audit records and usage metadata under RLS; raw transaction/lot persistence and a live background ingestion worker remain deployment work. Database execution should be validated with the included Supabase SQL tests in the target project.

CoinGecko wallet PnL is exposed only as `provider_reported` with CoinGecko provenance. It is not labelled or treated as Moneta-calculated PnL and must not be used to produce Moneta financial statements.
