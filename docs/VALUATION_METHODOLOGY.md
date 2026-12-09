# Valuation methodology

For a supported holding, spot value is calculated from quantity × price using
decimal-string arithmetic. The calculation records the asset, denomination,
price source, observation time, valuation time, and method version.

## Input validation

- Asset and currency must match the requested valuation.
- The price observation cannot be later than the valuation timestamp.
- Missing, invalid, or unsupported prices produce an unavailable result, not
  zero.
- Currency conversion is explicit. USD provider evidence is retained while a
  dated Frankfurter reference rate is used for local-currency display.
- Conversion failure does not relabel the source USD amount.

## Aggregate meaning

The workspace summary uses the latest imported snapshot for each active
wallet and sums the priced token values. It exposes unpriced holdings and
missing/incomplete wallet coverage. The result is a latest-import snapshot,
not full net worth, complete portfolio performance, a guaranteed liquidation
value, or a historical statement.

FIFO is an implemented deterministic realized-PnL primitive, but incomplete
event history remains incomplete. CoinGecko provider PnL is a separate
provider-reported measure. See
[Financial methodology](./FINANCIAL_METHODOLOGY.md) for calculation
assumptions and limitations.
