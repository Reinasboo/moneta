# API usage and cost controls

Moneta keeps provider credentials on the server and bounds requests at the integration layer. Usage visibility helps operators inspect consumption; it does not enforce a complete billing or quota system.

## Current controls

- Shared market responses use short cache windows; historical and category data use longer windows. Private wallet and workspace responses use private/no-store policies.
- Research inputs validate path segments, dates and pagination. Provider requests have a timeout.
- Wallet imports retrieve bounded pages, deduplicate queued work and retry with exponential delay up to five attempts.
- Live streams use short sessions and database leases with global and per-user limits.
- Vercel schedules wallet refresh and market monitoring once daily. These schedules do not provide continuous alerts.

## Observability

`api_usage` stores supported request records. The authenticated `/api/usage` route and workspace Usage panel show the last 24 hours of recorded requests, provider-reported credits when available, and recent import jobs. They are not an invoice or a complete count of every outbound request.

The provider account probe on 9 December 2026 reported 500 requests per minute and 500,000 monthly credits. Treat those as dated account metadata, not a hardcoded entitlement. Compare application records with the provider dashboard and refresh limits before a high-traffic demo.

Automatic budget alerts, subscription metering and account-wide quota enforcement remain future work. See [Operations](./OPERATIONS.md) and [CoinGecko integration](./COINGECKO_INTEGRATION.md).
