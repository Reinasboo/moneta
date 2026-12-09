# CoinGecko integration

CoinGecko provides Moneta's market and supported Solana wallet data. Provider
requests are centralized in `src/lib/coingecko.ts`,
`src/lib/coingecko-wallet.ts`, and `src/lib/coingecko-platform.ts`. Keys stay
server-side and routes normalize/validate provider payloads before exposing
them to the client.

## Integrated product paths

| Moneta route or workflow | Purpose | Access/cache boundary |
| --- | --- | --- |
| `GET /api/markets` | Market-ranked asset snapshot | Public market data; 60-second route cache |
| `GET /api/global` | Global market context | Public response; upstream fetch is not cached, route cache is 60 seconds |
| `GET /api/search?q=...` | Asset search, bounded query/results | Public market data; 60-second route cache |
| `GET /api/categories` | Market categories | Public market data; 300-second route cache |
| `GET /api/history/{coinId}?days=...&currency=...` | Market history; optionally converts dated points | Public data; 300-second route cache; local-currency history is bounded |
| `GET /api/platform` | Curated on-demand CoinGecko capability explorer | Authenticated; private no-store; individual capabilities can be gated or untested |
| `GET /api/market-stream?coinId=...` | Bounded live price stream | Authenticated, private no-store, lease-limited, and requires suitable streaming access |
| Authenticated wallet API | On-demand balances, trades, transfers, and provider PnL | Workspace authorized; private no-store |
| Wallet-import worker | Snapshot/event ingestion from supported wallet endpoints | Authenticated enqueue; server-side worker; bounded data pages and retries |
| `POST /api/coingecko/webhook` | Accepts configured signed provider events | Disabled unless webhook secret is configured; signature and payload size checked |

The exact exposed wallet query and response shape are maintained by
`src/app/api/workspaces/[workspaceId]/wallets/[walletId]/route.ts` and the
wallet types in `src/lib/coingecko-wallet.ts`.

## Provider access and secrets

Set `COINGECKO_API_BASE_URL` to the correct official Demo or Pro API host and,
when required, set `COINGECKO_API_KEY` as a server-only secret. The integration
uses the corresponding provider key header and restricts outbound requests to
approved CoinGecko hosts. Never add a `NEXT_PUBLIC_` prefix to a provider key.

The research workbench presents normalized results for the registered capabilities.
Endpoint entitlement, network coverage, request limits, fields,
commercial terms, and historical depth vary by account and endpoint. Confirm
these with the account owner and official CoinGecko documentation before
enabling a workflow.

## Wallet import semantics

Wallet import is read-only. It requests up to five balance pages of up to 100
records, plus provider-supported recent trade, transfer, and PnL data. Optional
Helius support can contribute native Solana activity. The worker persists
snapshots/events and coverage metadata; the coverage explicitly does not claim
full history. Failed jobs retry with bounded exponential delay and eventually
become failed.

Balance data can be partial, and individual activity endpoints can be
unavailable. The job state reports workflow completion, not completeness of
chain history. Native SOL coverage depends on optional Helius access.

## Caching and reliability

- Market list and search use 60-second provider revalidation and advertise
  60-second shared caching with 120-second stale-while-revalidate.
- Global market data is fetched without the upstream data cache and advertises
  60-second shared caching with 120-second stale-while-revalidate.
- Categories use 300-second shared caching.
- Historical series use 300-second provider and shared caching.
- FX routes use separate short-lived latest-rate and longer historical-rate
  caching; see [reporting-currency notes in the README](../README.md#reporting-currencies)
  and [Known limitations](./KNOWN_LIMITATIONS.md).
- User-specific wallet, finance, platform, report, and stream responses must
  not be shared-cached across users.
- Public API retry/backoff is not globally implemented. Wallet jobs have their
  own bounded retry behavior; do not assume every provider route retries.

## Verification record

The [capability matrix](./COINGECKO_CAPABILITY_MATRIX.md) records controlled
requests made from the development environment on December 9, 2026, including
requests against a public Solana System Program address. That evidence confirms
only those exact requests at that time. It does not establish production plan
entitlement, complete wallet history, or provider availability today.

For data interpretation, see [Solana integration](./SOLANA_INTEGRATION.md) and
[Evidence and provenance](./EVIDENCE_AND_PROVENANCE.md). For monitoring and
cost controls, see [API usage budget](./API_USAGE_BUDGET.md).
