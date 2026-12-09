# Security model

This document describes security boundaries implemented in the repository and
the evidence currently recorded for deployment. It is not a certification or
penetration-test report.

## Identity and authorization

Privy is the end-user identity provider. Moneta verifies the Privy access token
against the app's public JWKS and validates its expected issuer, audience, and
expiry. A server-side identity mapping associates the Privy subject with a
stable internal UUID. Moneta issues a short-lived ES256 token with that UUID as
`sub` and the Supabase `authenticated` role; Supabase validates it through
Moneta's public OIDC discovery and JWKS endpoints.

Browser database access uses the Supabase publishable key and the Moneta token.
Postgres RLS and workspace membership scope private data. Privy tokens are not
passed directly to Supabase, and the Supabase JWT signing secret is not used to
mint Moneta tokens.

## Privileged server operations

The Supabase service-role key bypasses RLS and must remain server-only. Server
routes use it only for narrowly scoped operations such as identity provisioning
and authorized background work. User-facing private routes should authenticate
the Moneta token, validate IDs and inputs, and enforce workspace access before
reading or mutating records.

Wallet import is read-only with respect to the blockchain. It does not sign
transactions. A registered public address does not prove that the user owns or
controls it.

## Provider and data handling

- CoinGecko and Helius credentials are server-side. The CoinGecko client
  restricts provider hosts and redacts configured keys from diagnostics.
- Frankfurter rates are public daily reference data. They are not executable FX
  prices and must not overwrite original USD source values.
- AI providers receive only the context required for a request, but provider
  retention and training terms differ. Review those terms before sending
  sensitive financial information.
- Telegram linking uses short-lived tokens; invitation tokens are one-time and
  must be delivered over an approved channel.
- Private wallet/API responses should use `Cache-Control: private, no-store`.

## Database controls

The migrations establish workspace-level RLS and role-aware write paths.
Workspace creation is atomic. Import jobs, financial events, snapshots,
classification reviews, reports, invitations, and market-delivery records
have dedicated policies or server-controlled functions. Review the current
migration files and Supabase project before asserting a policy is deployed.

Security changes require tests for unauthenticated access, cross-workspace
reads/writes, role boundaries, expired/replayed tokens, malformed input, and
provider failure behavior.

## Deployment evidence and caveats

On 9 December 2026, all ten migrations through `20261209210000_team_access.sql` were applied to the linked production project. Rollback-only SQL checks verified provisioning, import deduplication, classification review history and cross-workspace access denial. Recheck remote history for each subsequent release.

No claim of a complete security audit, formal threat assessment, or independent
penetration test is made. Report suspected exposure immediately, preserve
sanitized logs, and rotate exposed credentials at their issuing provider.

## Related documentation

- [Privy + Supabase authentication](./PRIVY_SUPABASE_AUTH.md)
- [Workspace permissions](./WORKSPACE_PERMISSIONS.md)
- [Database schema](./DATABASE_SCHEMA.md)
- [Operations runbook](./OPERATIONS.md)
