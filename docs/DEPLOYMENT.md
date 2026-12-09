# Development and deployment

This guide covers a safe deployment sequence for Moneta. Verify the target
environment before each step; local repository state does not prove what is
running remotely.

## Runtime requirements

- Node.js `>=20.9.0`
- npm
- Vercel (or a compatible Next.js host) for the application
- Supabase Postgres and Data API
- A publicly reachable HTTPS origin for Moneta's OIDC issuer
- Docker for local Supabase and pgTAP tests

## Local setup

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local`; never read secrets into terminal
   transcripts or commit `.env.local`.
3. Configure the relevant Supabase keys, Privy app ID, Moneta P-256 issuer
   settings, and CoinGecko key as described in
   [Privy + Supabase authentication](./PRIVY_SUPABASE_AUTH.md).
4. Add the local web origin to Privy. A hosted Supabase project cannot fetch an
   issuer that is only reachable on localhost.
5. Run `supabase start`, `supabase db reset`, and `supabase test db`.
6. Run `npm run preflight:production`, `npm run typecheck`, `npm test`, and
   `npm run build`.
7. Start the app with `npm run dev`.

AI, Telegram, webhook, streaming, FX, and optional Helius features require
their respective configuration and are independent of basic app startup.

## Production environment

Set environment variables in the production host's secret manager/Vercel
settings, not in source control. Use `.env.example` for the variable inventory.
Important groups:

| Group | Examples | Notes |
| --- | --- | --- |
| App | `NEXT_PUBLIC_APP_URL` | Must match the deployed HTTPS origin and redirects |
| Identity | `NEXT_PUBLIC_PRIVY_APP_ID`, `MONETA_AUTH_ISSUER`, `MONETA_AUTH_PRIVATE_KEY`, `MONETA_AUTH_KEY_ID` | Private signing key stays server-side; register the issuer in Supabase |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Service role is server-only and bypasses RLS |
| Market data | `COINGECKO_API_KEY`, `COINGECKO_API_BASE_URL` | Confirm plan and endpoint entitlements |
| Optional chain activity | `HELIUS_API_KEY` | Absence must not imply native activity completeness |
| Schedules | `CRON_SECRET` | Bearer secret used by Vercel Cron; `MONETA_CRON_SECRET` remains a legacy accepted name for market monitor |
| Optional webhook | `COINGECKO_WEBHOOK_SECRET` | Verify provider signature setup before enabling |
| AI | provider keys, `MONETA_AI_MODELS`, `MONETA_AI_DEFAULT_MODEL` | Allow-list only models whose provider key is configured |

Use Preview-specific credentials, origins, and databases for preview
deployments. Do not point a preview at production data unless explicitly
approved.

## Database migration release

On 9 December 2026, all ten migrations through `20261209210000_team_access.sql` were applied to the linked production project. Rollback-only SQL checks verified provisioning, import deduplication, classification review history and cross-workspace access denial. Recheck remote history for each subsequent release.

Before any database release:

1. Verify the linked project reference and environment.
2. Run `supabase migration list --remote` and compare local and remote state.
3. Review SQL, grants, RLS policies, and any backfill/locking implications.
4. Test with `supabase db reset` and `supabase test db` locally.
5. Back up production data and obtain explicit approval.
6. Apply only the reviewed migrations, then verify routes and RLS.

`supabase db push` is a production write when linked to production. Never use
it as an exploratory check.

## Authentication setup

Deploy Moneta to a stable HTTPS domain, configure the domain in the Privy app,
and set `MONETA_AUTH_ISSUER` to
`https://<domain>/api/auth/issuer`. Verify the public
`/.well-known/openid-configuration` and `/.well-known/jwks.json` endpoints.
Configure that exact issuer as Supabase Custom OIDC. Follow the step-by-step
[authentication guide](./PRIVY_SUPABASE_AUTH.md) and test sign-in, RLS-scoped
reads, workspace creation, and logout.

## Scheduled jobs and integrations

`vercel.json` declares two daily UTC cron jobs:

| Route | Schedule | Authentication |
| --- | --- | --- |
| `/api/cron/wallet-imports` | `0 6 * * *` | `Authorization: Bearer <CRON_SECRET>` |
| `/api/cron/market-monitor` | `15 6 * * *` | Bearer secret or `x-moneta-cron-secret` |

Set `CRON_SECRET` in the hosting environment. Verify the production host has
registered both schedules; local `vercel.json` alone does not run them.
Optional Telegram and CoinGecko webhooks require HTTPS and their configured
shared secrets. See [Operations](./OPERATIONS.md).

## Recorded deployment state

On 9 December 2026, all ten migrations through `20261209210000_team_access.sql` were applied to the linked production project. Rollback-only SQL checks verified provisioning, import deduplication, classification review history and cross-workspace access denial. Recheck remote history for each subsequent release.

## Release gates

- [ ] Correct commit, Vercel project, environment, and Supabase project confirmed.
- [ ] Local and remote migration lists compared; pending SQL reviewed.
- [ ] `npm run preflight:production` passes without displaying secret values.
- [ ] `npm run typecheck`, `npm test`, and `npm run build` pass.
- [ ] Auth issuer, Privy origin, RLS, and workspace isolation smoke-tested.
- [ ] CoinGecko markets and a permitted public-wallet import smoke-tested.
- [ ] Currency, partial-coverage, report, and enabled scheduler paths smoke-tested.
- [ ] Optional providers and webhook integrations tested only if enabled.
- [ ] Rollback/restore path and operator contact confirmed.

See [Judge guide](./HACKATHON_JUDGE_GUIDE.md) for a safe demo checklist.
