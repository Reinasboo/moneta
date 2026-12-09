# Moneta

**See what a market did to its participants.**

Built for [Long Tail: A Solana Hackathon](https://superteam.fun/earn/hackathon/long-tail/) ? **Analytics, Data & Media**

[Open Moneta](https://moneta-sand-mu.vercel.app) ? [Submission brief](docs/HACKATHON_SUBMISSION.md) ? [Documentation](docs/README.md)

Moneta reconstructs a bounded distribution of observed outcomes beneath
Solana price charts. It groups transaction-origin addresses by first entry
before, during, or after the largest measured hourly price gain in the
available sample, compares FIFO-matched results and remaining exposure, and
lets readers inspect transactions, pool sources, and calculations. Unknown
basis and missing history stay visible; public addresses are not identified
as people.

The current participant-outcomes research slice is the core product direction.
Personal and Business wallet workspaces remain platform capabilities, but are
not the differentiating product thesis.

Moneta is not a wallet, exchange, custodian, or investment adviser. It never
asks for seed phrases or private keys and cannot sign or move funds.

> **For judges:** start with the [Moneta judge guide](docs/HACKATHON_JUDGE_GUIDE.md)
> for the product story, recommended demo flow, and precise interpretation of
> the data.
>
> **For operators:** start with the [operations runbook](docs/OPERATIONS.md)
> and [deployment guide](docs/DEPLOYMENT.md). A feature present in this
> repository is not automatically enabled in a deployed environment.

## What is included

- **Participant outcomes** — select a trending Solana pool to identify a token, load cursor-paginated trade history across observed pools, compare entry timing around a measured hourly price move, and inspect public transaction evidence. The in-session processor caps its sample at 30,000 provider records.
- **Market intelligence** — CoinGecko asset discovery, market snapshots, historical charts, optional bounded live price streaming, and provider capability exploration.
- **Solana wallet intelligence** — public-address registry, on-demand/background import, token-balance snapshots, supported activity, and explicit import coverage.
- **Reviewable finance workflows** — local-currency presentation, activity classification review, workspace-scoped reports, alerts, investigations, and team invitations.
- **Personal and Business workspaces** — separate navigation and records, workspace membership, role-based access, and Supabase row-level security.
- **Grounded assistant** — read-only market and workspace questions with provider and evidence boundaries; availability depends on configured AI providers.
- **Authentication and integrations** — Privy sign-in, a short-lived Moneta token bridge to Supabase, CoinGecko, optional Helius activity, Frankfurter reference FX, and optional Telegram.

See the [capability matrix](docs/COINGECKO_CAPABILITY_MATRIX.md) and
[known limitations](docs/KNOWN_LIMITATIONS.md) before making coverage or
production-readiness claims.

## How CoinGecko API is used

CoinGecko supplies trending pool identity, cursor-paginated token trades across observed pools, token hourly marks, and broader market context. Readers can load older pages in controlled batches until pre-event acquisitions are observed, the provider has no further history, or the 30,000-record processing cap is reached. This is not a persistent backfill or complete chain indexer; loaded history is not retained across reloads. Supported wallet APIs continue to feed separate balance and activity workflows. See the [capability matrix and evidence](docs/COINGECKO_CAPABILITY_MATRIX.md) and [outcomes methodology](docs/PARTICIPANT_OUTCOMES_METHODOLOGY.md).

## How Solana is used

Public pool analysis groups observed Solana transaction-origin addresses and links their sampled swaps for inspection. It does not infer a person or complete holdings. Separately, users can add public Solana addresses to a workspace for supported wallet imports. Optional Helius indexing adds native SOL transfers and fees. Moneta reads chain data without signing transactions or taking custody.

## Work completed from 1 December onwards

The event-window implementation includes workspace onboarding, the Privy/Supabase identity bridge, currency selection, market research, wallet import jobs, financial event review, immutable reports, alerts, team access and scoped AI context. Release `18a65db` adds the expanded research workbench, persisted finance workflows and the Overview routing fix. The [original build plan](vision_build_plan.md) records the broader vision; [known limitations](docs/KNOWN_LIMITATIONS.md) defines the current boundary.

## Product captures and demo

The [submission brief](docs/HACKATHON_SUBMISSION.md) contains a three-minute recording plan and material checklist. Two to four screenshots or GIFs and a public demo video still need to be captured from the final deployment and linked here before submission.

## Reporting currencies

Each workspace's reporting currency controls how CoinGecko USD market values and USD-denominated wallet balances are displayed. Moneta converts current values with Frankfurter's latest reference rate and historical market-chart points with dated rates. The source amounts remain USD; a missing exchange rate is shown as unavailable rather than relabelled. Frankfurter rates are daily reference rates, not executable market quotes, and local-currency market history is limited to 366 days. CoinGecko percentage changes remain USD-denominated and are labelled accordingly.

## Product shape

```text
Web dashboard / Telegram
          │
          ▼
Next.js route handlers ── CoinGecko market + wallet APIs
          │
          ├── Moneta auth bridge (Privy → signed workspace token)
          ├── Optional Helius native Solana activity + Frankfurter reference FX
          ├── AI gateway (configured providers only)
          └── Supabase (Postgres, RLS, Auth/OIDC, import jobs, evidence)
```

Public market data uses shared provider routes. User and wallet records use
authenticated workspace-scoped requests. Import and monitoring jobs use
server-only credentials and are bounded by configured schedulers and provider
limits. The AI gateway receives scoped context and server-defined tools, not
database credentials or provider secrets. For request flows and trust
boundaries, see [Architecture](docs/ARCHITECTURE.md).

## Repository map

```text
src/app/                 Pages and route handlers
src/app/components/      Dashboard, workspace views and UI components
src/lib/                 Auth, AI, CoinGecko, Solana, Supabase and domain services
supabase/migrations/     Ordered production schema and RLS migrations
supabase/tests/          pgTAP policies and isolation tests
scripts/                 Brand generation and production preflight checks
docs/                    Judge guide, operator runbooks, product and engineering docs
public/brand/            Favicon, logo and generated brand exports
tests/                   Node test suite for core financial and security logic
```

## Run locally

Requirements: Node.js 20.9 or newer and npm. Docker is needed to run the local
Supabase stack and its database tests.

```bash
npm ci
copy .env.example .env.local       # PowerShell: Copy-Item .env.example .env.local
npm run preflight:production
npm run dev
```

Open `http://127.0.0.1:3000`. Keep `.env.local` uncommitted. The preflight command checks configuration shape, URLs, the signing key and model selection without printing secret values.

Useful commands:

```bash
npm run typecheck
npm test
npm run build
npm run start
npm run preflight:production
npm run brand:build
```

`npm run preflight:production` validates required environment-variable shape
without printing secret values. For local sign-in and workspace data, use a
configured Supabase project and a publicly reachable Moneta OIDC issuer;
localhost alone cannot serve the issuer to hosted Supabase.

## Environment configuration

Use `.env.example` as the complete key list. The most important groups are:

| Group | Variables | Where it is used |
| --- | --- | --- |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Browser client, RLS-backed data and server-only provisioning |
| Identity | `NEXT_PUBLIC_PRIVY_APP_ID`, `PRIVY_APP_SECRET_KEY`, `MONETA_AUTH_ISSUER`, `MONETA_AUTH_PRIVATE_KEY`, `MONETA_AUTH_KEY_ID` | Privy login and Moneta OIDC/JWT bridge |
| Market data | `COINGECKO_API_KEY`, `COINGECKO_API_BASE_URL`, `HELIUS_API_KEY` | CoinGecko and Solana data providers |
| AI | `MONETA_AI_DEFAULT_MODEL`, `MONETA_AI_MODELS`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_AI_API_KEY`, `OPENROUTER_API_KEY`, `MONETA_OPENAI_BASE_URL` | Multi-provider model gateway |
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | Account linking and webhook verification |
| App and jobs | `NEXT_PUBLIC_APP_URL`, `CRON_SECRET` (or `MONETA_CRON_SECRET`) | Redirects, metadata, wallet-import and market-monitor schedules |
| Optional delivery | `COINGECKO_WEBHOOK_SECRET` | Verifies signed CoinGecko webhook events |

Provider keys are server-only. Never prefix a secret with `NEXT_PUBLIC_`, paste a private key into a wallet field or commit `.env.local`.

## Supabase workflow

The repository is linked to the production project named `moneta` in `eu-west-1`. Review migrations before applying them:

```bash
supabase start
supabase db reset
supabase test db
supabase link --project-ref pgjqvdaizxxyjnqdmpxs
supabase db push --remote
```

`supabase db push --remote` writes to the linked hosted database. Review the migration diff, verify
the target project and compare local/remote migration history before applying.
Do not assume every migration currently in the repository is already deployed.
See the [deployment guide](docs/DEPLOYMENT.md) for release checks.

## Vercel deployment

The GitHub repository is connected to the Vercel project `moneta` and currently has a production URL at `https://moneta-sand-mu.vercel.app`. `vercel.json` makes the build contract explicit:

- Framework: Next.js
- Install command: `npm ci`
- Build command: `npm run build`
- Node.js: `>=20.9.0`

In Vercel Project Settings → Environment Variables, add the values from `.env.example` to the appropriate Preview and Production scopes. For production:

1. Set `NEXT_PUBLIC_APP_URL` to the final HTTPS domain.
2. Add that origin to Privy’s allowed web origins.
3. Configure Moneta’s issuer discovery/JWKS as the Supabase Custom OIDC provider.
4. Use the production Supabase URL and keys; keep the service-role key server-only.
5. Set the Telegram webhook only after the HTTPS deployment is live.
6. Run `npm run preflight:production` with the production environment before promoting the release.

Vercel automatically creates preview deployments for GitHub branches. Do not point Telegram or production OAuth redirects at a preview URL unless it is an intentional test environment.

## Telegram setup

Set the bot token, public username and a long random webhook secret. In Telegram, users start the flow from **Account → Connect Telegram** in Moneta. The link token is short-lived and stored hashed. After the link is confirmed, the bot supports normal questions, `/help` and `/workspace <workspace-id>`; every workspace switch is checked against membership.

Register the webhook against the deployed HTTPS origin:

```text
https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://your-domain.example/api/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
```

The webhook route rejects requests without the matching
`X-Telegram-Bot-Api-Secret-Token`. Verify current webhook behavior and provider
data-handling terms before enabling Telegram in production.

## AI configuration and accuracy

Moneta supports multiple providers through a server-managed model allow-list. Personal instructions and conversation history are scoped to each user and workspace. Model names are not exposed in the product interface. `MONETA_AI_MODELS` is an allow-list; `MONETA_AI_DEFAULT_MODEL` must be one of its entries. Provider adapters normalize responses and the policy layer limits tools, validates workspace scope and records conversation/memory state.

Financial answers should be grounded in a live tool result or clearly marked as an estimate. The model is not treated as an authority: users should verify prices, tax obligations and execution decisions independently. See [docs/AI_TRAINING_PLAYBOOK.md](docs/AI_TRAINING_PLAYBOOK.md) for evaluation, grounding and failure-handling guidance.

## Documentation and product status

The [documentation index](docs/README.md) is the map for all product,
engineering, security, and operations material. The [vision build plan](vision_build_plan.md)
records broader product intent; it is not a shipped-feature checklist. Use the
[judge guide](docs/HACKATHON_JUDGE_GUIDE.md) and capability matrix for current
claims, and the operations runbook for pre-demo verification.

## Further documentation

- [Deployment runbook](docs/DEPLOYMENT.md)
- [Operations runbook](docs/OPERATIONS.md)
- [Hackathon judge guide](docs/HACKATHON_JUDGE_GUIDE.md)
- [Documentation index](docs/README.md)
- [CoinGecko capability matrix](docs/COINGECKO_CAPABILITY_MATRIX.md)
- [Privy + Supabase authentication](docs/PRIVY_SUPABASE_AUTH.md)
- [AI training playbook](docs/AI_TRAINING_PLAYBOOK.md)
- [Vision build plan](vision_build_plan.md)

## License

No license is declared in this repository. The hackathon requires public source access. Confirm anonymous repository access and select a license before submission.
