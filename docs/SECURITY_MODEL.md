# Security model

## Current database boundary

The foundation migration enables RLS on every table it creates and grants authenticated users only the operations needed by the first workspace and wallet registry. Membership checks run through narrowly scoped `SECURITY DEFINER` helpers with an empty `search_path`, avoiding recursive membership policies. Workspace creation is an atomic RPC that binds the creator to the owner role.

Wallet reads are workspace-member scoped. Wallet writes require an owner, admin or finance-manager role. Ordinary authenticated users cannot delete wallets or write audit rows. Wallet insert/update triggers record an actor and change summary in the append-only audit table.

## Authentication flow

Privy is the end-user identity provider. `POST /api/auth/supabase-token` verifies Privy's ES256 access token using the app's public JWKS and validates its audience and issuer before provisioning an internal UUID mapping. The server signs a five-minute Moneta JWT with its own P-256 key, a UUID `sub`, and `role: authenticated`; the public custom-OIDC issuer exposes only the corresponding verification key. The Supabase project must trust this issuer.

The browser uses the Supabase publishable key and the Moneta JWT through the Supabase `accessToken` callback. Database queries continue to rely on Postgres RLS and `auth.uid()`, which now resolves the bridge's internal UUID. The service-role key is used only by the server token-exchange route to call the restricted `ensure_privy_identity` RPC; it is never used for ordinary dashboard queries. Wallet API requests carry the Moneta JWT, which the server verifies before selecting the requested wallet through RLS, rejecting archived or unverified networks, and calling CoinGecko. Wallet responses use private no-store headers and are not cached across users.

Privy tokens are never sent directly to Supabase: their DID subject and claims do not satisfy the existing UUID-based RLS model or Supabase's third-party OIDC role requirement. Supabase's JWT signing secret is not used to mint bridge tokens.

## Credentials

CoinGecko keys must remain server-side. The provider client only sends the key to the official CoinGecko API v3 hosts and redacts it from provider error diagnostics. Supabase publishable keys may be used by a browser client only when RLS is active and correct. A Supabase service-role key bypasses RLS and must never be exposed to a browser bundle, client response, committed file or public log.

## Known gaps

- No Supabase project is configured, so the migration and RLS tests have not run against PostgreSQL.
- Workspace invitations now use one-time hashed tokens with seven-day expiry; the token is returned once for delivery through a trusted email channel. Membership role changes are owner/admin scoped, and invitation acceptance uses the server-side service role only after token verification.
- Wallet registration validates Solana public-key encoding, but does not prove ownership; no chain ingestion or balance syncing exists.
- Broader RLS tests are required as financial tables and APIs are added. AI tools, reports and exports must be workspace-scoped independently of database policies.
- Telegram linking uses a short-lived, hashed token and a server-only bot webhook secret. Telegram messages are mapped to the linked Moneta user and selected workspace, then routed through the same Moneta JWT and AI policy as the dashboard. Unlinking removes the chat mapping without deleting the Moneta account.
