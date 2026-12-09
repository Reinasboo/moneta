# Operations runbook

This runbook is for local development, a hackathon demo, and production
operators. It is not a substitute for checking the target environment: the
repository can contain migrations or features that are not deployed.

## 1. Before a demo or release

1. Confirm the deployment URL, branch/commit, Vercel environment, and Supabase
   project are the intended ones.
2. Compare local and remote migration history. The 9 December baseline has all ten migrations through `20261209210000_team_access.sql` applied.
3. Confirm required environment variables are present in the correct Vercel
   scope. Run `npm run preflight:production`; it reports missing variable names
   but does not print secret values.
4. Run `npm ci`, `npm run typecheck`, `npm test`, and
   `npm run build` on the release commit.
5. Verify the Privy origin, Moneta OIDC discovery/JWKS, and Supabase
   authentication configuration against the deployed HTTPS origin.
6. Smoke-test market data, a supported public Solana address, wallet import,
   currency conversion, report generation, and any enabled scheduled jobs.
7. Check the [capability matrix](./COINGECKO_CAPABILITY_MATRIX.md) and
   [known limitations](./KNOWN_LIMITATIONS.md) before making a demo claim.

Use synthetic or explicitly approved test accounts. Never put secrets, private
keys, or seed phrases into a demo workspace, issue, log, or screen recording.

## 2. Local development

Requirements: Node.js `>=20.9.0`, npm, and Docker for local Supabase.

```powershell
npm ci
Copy-Item .env.example .env.local
supabase start
supabase db reset
supabase test db
npm run typecheck
npm test
npm run dev
```

Set up Privy, Supabase, CoinGecko, and the Moneta issuer as described in
[deployment](./DEPLOYMENT.md) and [Privy + Supabase auth](./PRIVY_SUPABASE_AUTH.md).
A hosted Supabase project cannot fetch an issuer served only from localhost.
Keep `.env.local` untracked and do not display its contents while diagnosing
configuration.

## 3. Database changes and releases

Migration files are ordered in `supabase/migrations`. Before applying:

- Review every migration and its RLS policies.
- Confirm the Supabase project reference and environment.
- Compare `supabase migration list --remote` output with the remote project.
- Run `supabase db reset` and `supabase test db` against local Supabase.
- Run the app-level typecheck, unit tests, and production build.
- Back up production data and obtain explicit approval before a production
  migration.

`supabase db push` and `supabase db push --remote` change a database. They are
not validation commands. Do not execute them against production without an
approved release.

## 4. Scheduled jobs

`vercel.json` currently schedules:

| Route | Schedule | Purpose |
| --- | --- | --- |
| `/api/cron/wallet-imports` | `0 6 * * *` UTC | Schedule eligible wallet refreshes and process a bounded number of queued imports |
| `/api/cron/market-monitor` | `15 6 * * *` UTC | Evaluate active price, percentage, and volume alert rules |

Set `CRON_SECRET` in Vercel for both Vercel Cron jobs. The wallet-import route
expects `Authorization: Bearer <secret>`. The market-monitor route accepts the
same Bearer authorization or `x-moneta-cron-secret`; it also supports the
legacy `MONETA_CRON_SECRET` environment name. Prefer one consistent secret and
rotate it if exposed. Vercel Cron uses the configured secret as its Bearer
token.

The wallet import endpoint queues a job after workspace authorization. The
worker uses a service-role client, reads supported CoinGecko data, records a
snapshot and coverage metadata, and retries failed jobs with a bounded retry
count. It is not a full historical chain indexer. A successful job status does
not mean every supported asset or all historical activity was found.

Alert rules only notify through persisted alert events; this cron route does
not send email, Telegram, or push notifications. The monitor currently
evaluates `price`, `percentage`, and `volume` rules. Do not promise alert
delivery unless an independently configured notification path exists.

## 5. Provider configuration

- **CoinGecko:** keep `COINGECKO_API_KEY` server-side and use the matching
  documented API base URL. Confirm plan entitlements, rate limits, and terms
  with the account owner. Market snapshots, wallet imports, and optional live
  streams have distinct request patterns.
- **Helius:** optional native Solana activity. Its absence or an upstream
  failure must leave native transfer coverage marked unavailable; do not infer
  full Solana history.
- **Frankfurter:** public daily reference FX rates. A missing rate must remain
  an explicit conversion failure, not a relabelled USD value.
- **AI provider:** only server-configured, allow-listed models are available.
  Review provider data-retention terms before using real financial information.
- **Telegram / CoinGecko webhook:** optional integrations. Register only after
  the public HTTPS deployment and secrets have been verified.

See [CoinGecko integration](./COINGECKO_INTEGRATION.md),
[OpenRouter](./OPENROUTER.md), and [API usage budget](./API_USAGE_BUDGET.md).

## 6. Health checks and troubleshooting

| Symptom | First checks |
| --- | --- |
| Sign-in works but workspace data is missing | Privy allowed origin; issuer discovery/JWKS URL; Supabase Custom OIDC provider; JWT expiry; migration history; RLS membership |
| Market pages are empty | CoinGecko key/base URL; server logs/status; provider entitlement and rate limit; `GET /api/markets` |
| Wallet import remains queued or fails | `CRON_SECRET`; Vercel Cron configuration; job attempts/status; wallet active status; provider access; required ingestion migration |
| Values are missing in a local currency | Workspace `base_currency`; `/api/fx/rates`; Frankfurter availability and returned date; no automatic USD fallback is intended |
| Alert rule has no event | Rule active state; supported rule type; `CRON_SECRET`; `vercel.json` deployment; matching CoinGecko asset ID/symbol |
| Live stream is rejected or ends | CoinGecko Pro streaming entitlement/key; authenticated Moneta session; stream lease limits; 45-second stream bound |
| CSV/PDF download fails | Snapshot exists; report ID belongs to the active workspace; required finance and reporting migrations are deployed |

Record timestamps, route, HTTP status, deployment commit, and sanitized
request IDs when escalating. Never log access tokens, provider keys, invitation
tokens, wallet secrets, or full private account data.

## 7. Incident and recovery principles

- **Provider outage:** preserve the last clearly timestamped snapshot if
  available; show stale/unavailable status and avoid inventing a replacement.
- **Import failure:** inspect the job status and sanitized error, check provider
  health and rate limits, then allow the bounded retry or enqueue a fresh
  import. Do not mark a partial snapshot complete manually.
- **Unexpected workspace visibility:** disable the affected endpoint/feature,
  preserve relevant audit evidence, verify RLS and auth token scope, and follow
  the organization's incident process.
- **Secret exposure:** revoke/rotate the affected credential at its issuer,
  redeploy with the new secret, and review access logs. Do not commit the
  replacement.
- **Bad release:** roll back the application to a known deployment when safe.
  Database migrations may not be reversible; use a reviewed forward fix or
  restore procedure rather than ad hoc destructive SQL.

## 8. Production operator checklist

- [ ] Correct commit, domain, Vercel scope, and Supabase project confirmed.
- [ ] Remote migration history reviewed; no migration is assumed deployed.
- [ ] Privy origin and Moneta OIDC discovery/JWKS verified from the public internet.
- [ ] RLS/database tests run for the release schema.
- [ ] Preflight, typecheck, unit tests, and production build pass.
- [ ] CoinGecko API plan, rate limits, and wallet endpoint entitlements confirmed.
- [ ] `CRON_SECRET` configured; scheduled routes return expected status.
- [ ] Optional Helius, AI, Telegram, webhook, and streaming features tested only if enabled.
- [ ] A real workspace smoke test is complete using an approved public test address.
- [ ] No credential or private wallet material appears in client assets or logs.
