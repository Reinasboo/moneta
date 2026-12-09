# Moneta

Moneta is a private financial intelligence workspace for people and small teams who want a clear view of their money across wallets, markets and decisions. It combines a calm dark dashboard with auditable market data, workspace-level access control and an AI copilot that can be used in the web app or through Telegram.

The product is designed around one simple promise: answer financial questions with the evidence, context and boundaries needed to make a better decision. Moneta is not a custody product, exchange or investment adviser. It never asks for seed phrases or private keys.

## What is included

- **Overview dashboard** — portfolio value, market movement, recent activity and a concise “what changed” view.
- **Workspaces** — separate personal and business contexts with explicit membership, row-level isolation and a configurable reporting currency.
- **Wallet registry** — register public Solana addresses, label them and keep the source of every balance visible.
- **Market intelligence** — CoinGecko-backed asset search, prices, market data, watchlists and cache-aware requests.
- **Financial engine** — holdings, performance, cash-flow style summaries, exposure and portfolio snapshots.
- **AI workspace** — model-agnostic chat, user memory, private instructions, model preferences and tool-backed answers.
- **Telegram bridge** — link a Telegram account to a Moneta workspace and ask the same authenticated copilot questions away from the dashboard.
- **Monitoring** — cron-ready market checks and deduplicated alert events.
- **Brand system** — abstract Moneta mark, favicon, app icons and reusable brand assets in `public/brand`.
- **Security foundation** — Privy identity, Moneta-signed short-lived bridge tokens, Supabase RLS and server-only provider credentials.

## Reporting currencies

Each workspace's reporting currency controls how CoinGecko USD market values and USD-denominated wallet balances are displayed. Moneta converts current values with Frankfurter's latest reference rate and historical market-chart points with dated rates. The source amounts remain USD; a missing exchange rate is shown as unavailable rather than relabelled. Frankfurter rates are daily reference rates, not executable market quotes, and local-currency market history is limited to 366 days. CoinGecko percentage changes remain USD-denominated and are labelled accordingly.

## Product shape

```text
Web dashboard / Telegram
          │
          ▼
Next.js route handlers ── CoinGecko ── Solana RPC
          │
          ├── Moneta auth bridge (Privy → signed workspace token)
          ├── AI gateway (OpenAI / Anthropic / Google / compatible APIs)
          └── Supabase (Postgres, RLS, Auth/OIDC, Realtime)
```

Every request is resolved in a workspace context. The AI gateway receives a constrained tool registry and a user-scoped context; it does not get arbitrary database access or provider secrets. Telegram messages use the same `/api/ai/chat` path as the web application after the chat has been securely linked.

## Repository map

```text
src/app/                 Pages and route handlers
src/components/          Shared dashboard, navigation and UI components
src/lib/                 Auth, AI, CoinGecko, Solana, Supabase and domain services
supabase/migrations/     Ordered production schema and RLS migrations
supabase/tests/          pgTAP policies and isolation tests
scripts/                 Brand generation and production preflight checks
docs/                    Deployment, auth, AI and product implementation notes
public/brand/            Favicon, logo and generated brand exports
tests/                   Node test suite for core financial and security logic
```

## Run locally

Requirements: Node.js 20.9 or newer, npm, and Docker if you want the local Supabase stack.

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
npm run brand:build
```

## Environment configuration

Use `.env.example` as the complete key list. The most important groups are:

| Group | Variables | Where it is used |
| --- | --- | --- |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Browser client, RLS-backed data and server-only provisioning |
| Identity | `NEXT_PUBLIC_PRIVY_APP_ID`, `PRIVY_APP_SECRET_KEY`, `MONETA_AUTH_ISSUER`, `MONETA_AUTH_PRIVATE_KEY`, `MONETA_AUTH_KEY_ID` | Privy login and Moneta OIDC/JWT bridge |
| Market data | `COINGECKO_API_KEY`, `COINGECKO_API_BASE_URL`, `HELIUS_API_KEY` | CoinGecko and Solana data providers |
| AI | `MONETA_AI_DEFAULT_MODEL`, `MONETA_AI_MODELS`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_AI_API_KEY`, `MONETA_OPENAI_BASE_URL` | Multi-provider model gateway |
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | Account linking and webhook verification |
| App and jobs | `NEXT_PUBLIC_APP_URL`, `MONETA_CRON_SECRET` | Redirects, metadata, webhooks and scheduled monitoring |

Provider keys are server-only. Never prefix a secret with `NEXT_PUBLIC_`, paste a private key into a wallet field or commit `.env.local`.

## Supabase workflow

The repository is linked to the production project named `moneta` in `eu-west-1`. Review migrations before applying them:

```bash
supabase start
supabase db reset
supabase test db
supabase link --project-ref pgjqvdaizxxyjnqdmpxs
supabase db push
```

`supabase db push` is a production write. Run it from the reviewed commit and confirm the target project first. The migration set creates workspace isolation, AI preferences and conversations, Telegram linking, wallet/portfolio data and the supporting RLS policies.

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

The webhook route rejects requests without the matching `X-Telegram-Bot-Api-Secret-Token`. It never exposes model keys, private wallet material or another workspace’s data.

## AI configuration and accuracy

Moneta supports multiple providers and per-user model selection. `MONETA_AI_MODELS` is an allow-list; `MONETA_AI_DEFAULT_MODEL` must be one of its entries. Provider adapters normalize responses and the policy layer limits tools, validates workspace scope and records conversation/memory state.

Financial answers should be grounded in a live tool result or clearly marked as an estimate. The model is not treated as an authority: users should verify prices, tax obligations and execution decisions independently. See [docs/AI_TRAINING_PLAYBOOK.md](docs/AI_TRAINING_PLAYBOOK.md) for evaluation, grounding and failure-handling guidance.

## Production checklist

- [ ] Production HTTPS domain and `NEXT_PUBLIC_APP_URL` configured.
- [ ] Privy origins and Supabase Custom OIDC issuer configured.
- [ ] Supabase migrations reviewed, pushed and RLS tests passing.
- [ ] All required Vercel environment variables set in the correct scopes.
- [ ] `npm run preflight:production`, `npm run typecheck`, `npm test` and `npm run build` passing.
- [ ] Telegram webhook secret set and webhook registered after deployment.
- [ ] Cron scheduler sends `x-moneta-cron-secret` to `/api/cron/market-monitor`.
- [ ] No secrets, seed phrases or private keys in logs, commits or client bundles.
- [ ] Preview and production smoke tests completed with a real workspace and a non-custodial public wallet.

## Further documentation

- [Deployment runbook](docs/DEPLOYMENT.md)
- [Privy + Supabase authentication](docs/PRIVY_SUPABASE_AUTH.md)
- [AI training playbook](docs/AI_TRAINING_PLAYBOOK.md)
- [Vision build plan](vision_build_plan.md)

## License

This repository is private and intended for the Moneta product team. Add a license before distributing the code outside the team.
