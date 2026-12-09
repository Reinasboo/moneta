# Architecture

Moneta is a Next.js modular monolith. Public market data is served through a server route; Privy authenticates end users, while Supabase Postgres and its Data API provide workspace persistence and RLS.

## Current request flows

### Public market data

`src/app/page.tsx` -> `GET /api/markets` and `GET /api/global`; `GET /api/search` serves discovery; `GET /api/categories` serves market categories; `GET /api/history/{coinId}` serves historical prices -> `src/lib/coingecko.ts` -> CoinGecko market, global, search, categories and market-chart endpoints

The CoinGecko key is read only by the server integration. Market responses are normalized and cached; invalid provider responses and upstream errors remain visible as service errors.

### Authentication and workspace data

`/auth` uses the Privy React SDK. The browser sends the Privy access token to `POST /api/auth/supabase-token`; the server verifies it against Privy's public JWKS and provisions a stable internal UUID for the Privy subject. Moneta exchanges that identity for a five-minute ES256 JWT with a UUID `sub` and the `authenticated` role. The app publishes OIDC discovery and JWKS endpoints at the configured issuer so Supabase can validate this token.

`/workspaces`, `/workspaces/[id]`, and `/account` use the Supabase publishable-key client with the short-lived Moneta JWT supplied through the client `accessToken` callback. Existing `auth.uid()`-based Postgres RLS continues to scope requests to the internal UUID identity and workspace membership. Workspace creation goes through the atomic `create_workspace` database function. The server-only service-role key is restricted to identity provisioning; the wallet API validates the Moneta token and resolves the requested wallet through RLS before calling CoinGecko.

### Database

Supabase migration files are under `supabase/migrations`. Workspace and wallet ownership are explicit in the schema; wallet addresses are registry records only and are not treated as verified holdings.

### Financial intelligence

`src/lib/financial-intelligence.ts` contains pure, deterministic valuation, flow-treatment, event-idempotency and transfer-candidate primitives. It keeps missing prices explicit, retains timestamps and sources, and never turns a candidate transfer into a confirmed accounting event. These results are not persisted yet; PnL and financial statements remain unimplemented pending explicit accounting methodology decisions.

## Current boundaries

- The application has no ingestion worker or durable job queue.
- Solana wallet balances, trades, token transfers, and provider-reported PnL are available on demand; data is not persisted or ingested in the background. Native SOL transfers are not included by the provider transfer endpoint.
- CoinGecko market data is the only implemented provider family.
- Business team invitations and role administration are not yet exposed in the UI.
- The database migration and pgTAP suite require a local or hosted Supabase Postgres environment to run.
- Supabase must be configured with the deployed Moneta custom OIDC issuer; see [Privy and Supabase auth setup](./PRIVY_SUPABASE_AUTH.md).
