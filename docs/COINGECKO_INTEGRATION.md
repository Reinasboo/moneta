# CoinGecko integration

## Current implementation

The market dashboard calls Moneta's server routes at `GET /api/markets` and `GET /api/global`; coin discovery is available through `GET /api/search?q=...`, categories through `GET /api/categories`, and historical market series through `GET /api/history/{coinId}?days=...&currency=...`. Historical series default to USD; other supported reporting currencies are converted using dated rates. `GET /api/fx/rates?base=USD&quote=EUR` serves current exchange rates, while `from` and `to` request a bounded historical range. Authenticated wallet members can request `/api/workspaces/{workspaceId}/wallets/{walletId}?view=balances|trades|transfers|provider-pnl`. The wallet detail UI exposes provider-reported PnL on demand and labels it as distinct from Moneta accounting. The browser never receives or sends the CoinGecko key. The integration validates provider payloads and normalizes market and wallet data.

The `perPage` query parameter accepts integers from 1 to 100. Invalid values return HTTP 400 before an upstream request. The current UI requests the default 50 records and filters them locally. Global market context is fetched when the Markets view is opened. Search requests require 2–80 characters and return at most 20 normalized coin results; category results are capped at 20 even if the provider returns more. Historical requests accept a fixed list of supported day ranges and preserve provider timestamps; these series are not yet used to calculate portfolio returns.

Workspace reporting currencies are validated against Frankfurter before creation or update. Frankfurter is a free daily reference-rate service and does not provide intraday executable quotes. Live market values, wallet balances and provider-reported PnL use the latest available rate; historical market-chart points use the last rate on or before each point's date. Conversion failures remain visible and do not fall back to a USD value under a local-currency label. CoinGecko percentage changes remain USD-based.

## Configuration and authentication

Set `COINGECKO_API_BASE_URL` and, when available, `COINGECKO_API_KEY` in server-only environment configuration. Use the Demo API base (`https://api.coingecko.com/api/v3`) with a Demo key, or the Pro API base (`https://pro-api.coingecko.com/api/v3`) with a Pro key. The client sends the corresponding `x-cg-demo-api-key` or `x-cg-pro-api-key` header. Never add a `NEXT_PUBLIC_` prefix to the provider key.

The local server configuration has a provider key and the matching API base URL; neither is committed or included in client responses. Market, global, search, historical-price, asset-list, platform-list, and simple-price requests returned HTTP 200. Solana wallet balances, trades, token transfers, and provider PnL also returned HTTP 200 when checked with the public System Program address. Only Solana is enabled in the wallet integration; the exact plan, remaining endpoint families, and subscription terms still require verification. See the [capability matrix](./COINGECKO_CAPABILITY_MATRIX.md).

## Reliability and usage

- Market and search fetches use Next.js revalidation for 60 seconds; historical series use 300 seconds. Global data bypasses the Next.js data cache to avoid persisting upstream client errors; its route response is cacheable for 60 seconds at the shared-cache layer.
- Provider requests include a descriptive Moneta User-Agent, as required for stable public API access.
- The route response advertises 60 seconds of shared cache and 120 seconds of stale-while-revalidate.
- The response is runtime-validated before normalization. Unexpected payloads become explicit provider errors.
- Provider failures return an error response and are logged server-side; the UI has an unavailable state rather than invented financial data.
- Wallet responses are authenticated server-side, checked against workspace RLS, and sent with `Cache-Control: private, no-store`. Wallet requests are user initiated rather than polled. Trade history uses provider cursors and the default seven-day window; native SOL token transfers are not supported by this endpoint.
- Retry/backoff, centralized usage-credit tracking, request deduplication across endpoint families, and a persistent cache are not yet implemented.

CoinGecko documentation states successful requests consume credits, and per-minute limits depend on the plan. Avoid adding dashboard-specific fetches for data already cached by the shared integration.

## Next implementation work

1. Add typed services for supported asset lookup, historical prices and category data.
2. Add endpoint fixtures captured from the configured account and tests for provider errors, nullable values and malformed responses.
3. Add provider-usage accounting and bounded retry behavior after confirming the plan's rate limits.
4. Add onchain services only after endpoint/network access is tested; preserve source timestamps and pagination cursors.
