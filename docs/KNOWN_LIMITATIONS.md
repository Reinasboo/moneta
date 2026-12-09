# Known limitations

This list is intentionally explicit so that judges, users, and operators can
distinguish a useful prototype from a complete financial system. Limitations
may change; check the current deployment and provider capability matrix before
relying on a claim.

## Wallet and chain data

- Wallet support is Solana-focused. Registering a public address does not prove
  control or ownership.
- CoinGecko wallet APIs return provider-supported windows and pages, not a
  complete historical chain ledger. Imports are bounded; coverage metadata
  records whether the current balance pagination completed and whether trades
  or transfers were available.
- Native SOL activity depends on optional Helius support. A missing Helius key,
  failure, or unsupported event must be treated as missing coverage.
- Wallet imports may return partial results when one activity provider is
  unavailable. "Import complete" describes job completion, not historical
  completeness.
- NFTs, DeFi positions, liquidity positions, bridge activity, spam assets,
  and every transaction type are not guaranteed to be represented.

## Participant-outcomes research

- The research prototype uses a selected trending Solana pool to identify a
  token, requests the newest 300 token trades across observed Solana pools,
  and can load older cursor pages in sequential batches. The in-session
  processor is capped at 30,000 provider records; pages and cursor progress
  are not persisted across reloads. This is not a token-launch dataset,
  persistent historical index, or all-venue ledger.
- The participant key is a swap's transaction-origin address. It may be an
  aggregator or other program-controlled address and does not establish a
  unique person, buyer, or beneficial owner.
- Entry groups compare first observed acquisitions with the largest positive
  eligible hourly candle return. This is a reproducible move proxy, not a
  token launch, trending-onset, or causal event. Cross-event comparisons are
  labeled incomplete until first observed acquisitions are present on both
  sides of the move; the UI can load older pages to seek pre-move activity.
- Same-direction fills from one transaction are combined; signatures with
  conflicting flow details and same-second opposing flows are excluded because
  order cannot be established. FIFO basis includes only normalized
  acquisitions in the loaded sample. Earlier trades outside the sample,
  transfers, and fees are absent; sales without sample basis remain unknown.
- Remaining sample quantity may differ from actual holdings. Historical marks
  depend on up to 100 hourly token candles; a selected-pool last-trade mark is
  an explicitly identified fallback. A missing eligible mark makes an open
  position outcome unavailable.
- “Matched realized P&L” and “observed outcome” are sample calculations, not
  complete participant P&L, and should not be published without their coverage
  and methodology.

## Financial interpretation

- Latest wallet value is the sum of priced token values in each active wallet's
  latest imported snapshot. It is not complete net worth, historical
  performance, a liquidation value, or an audited statement.
- CoinGecko wallet PnL is provider-reported and may use provider-specific
  methodology. It is not Moneta-calculated PnL.
- Classification review provides an auditable human decision; it does not
  independently verify the event's economic meaning.
- Matching internal transfers requires evidence and is not inferred from equal
  amounts alone.
- Tax, accounting, regulatory, and jurisdiction-specific advice is outside
  this product.

## Markets, streaming, and FX

- CoinGecko plan entitlements, rate limits, fields, coverage, and availability
  vary. A successful test request does not guarantee production access.
- A quote or trading-volume figure is not a guaranteed executable price or
  available liquidity.
- Live price streaming requires the appropriate CoinGecko plan, key, database
  lease migration, and authenticated session. It is bounded and may end or be
  rejected under capacity constraints.
- Frankfurter supplies daily reference FX rates. It is not a real-time
  transaction or bid/ask rate. Historical local-currency chart support is
  bounded; rates use the last published rate on or before a point's date.
- If FX is unavailable, the interface must not silently relabel USD as a local
  currency.

## Operations and product scope

- Scheduled imports and alert evaluation require the deployed Vercel Cron
  configuration and `CRON_SECRET`.
- Alert events are persisted; the market monitor does not itself guarantee
  email, push, or Telegram delivery.
- Team invitation tokens are created by Moneta but email delivery is out of
  band. Do not send raw tokens through untrusted channels.
- AI output depends on configured providers, model allow-list, and provider
  data-handling terms. It is read-only and can be unavailable.
- All ten migrations through `20261209210000_team_access.sql` were applied on 9 December 2026. Verify subsequent release changes against remote history.
- No independent security audit or complete production-readiness certification
  is claimed.

Related: [Capability matrix](./COINGECKO_CAPABILITY_MATRIX.md),
[financial methodology](./FINANCIAL_METHODOLOGY.md),
[operations runbook](./OPERATIONS.md).
