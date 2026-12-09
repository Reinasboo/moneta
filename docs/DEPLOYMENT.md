# Development and deployment setup

## Local application

1. Install Node.js and npm.
2. Run `npm ci`.
3. Copy `.env.example` to `.env.local`.
4. Configure the Supabase URL and publishable key, Privy app ID, service-role key, Moneta issuer URL and P-256 signing key. Keep all private keys server-side. Privy tokens are verified using its public JWKS; no app secret is needed for this flow.
5. Add the local application origin to the Privy app's allowed web origins. The Moneta OIDC issuer must be reachable by Supabase; a hosted Supabase project cannot fetch an issuer running only on localhost.
6. Optionally set a server-side CoinGecko key and the matching API base URL. Never use a `NEXT_PUBLIC_` prefix for the CoinGecko key.
7. Start the local Supabase stack with Docker available by running `supabase start`.
8. Apply migrations with `supabase db reset`, then run RLS tests with `supabase test db`.
9. Run the application with `npm run dev`.

To enable model-backed answers, set at least one of `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GOOGLE_AI_API_KEY`, then list the allowed IDs in `MONETA_AI_MODELS` and choose `MONETA_AI_DEFAULT_MODEL`. These keys are server-only. Users select their own default model and private instructions in Account settings; no user preference is shared across accounts.

## Telegram

Set `TELEGRAM_BOT_TOKEN`, the public `TELEGRAM_BOT_USERNAME`, and a random `TELEGRAM_WEBHOOK_SECRET`. Register the webhook with Telegram:

```text
https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://your-domain.example/api/telegram/webhook&secret_token=<WEBHOOK_SECRET>
```

Users link their account from Account → Telegram. Moneta stores only a hashed, short-lived link token. After linking, the webhook maps the Telegram chat to that user and selected workspace, then calls the same authenticated `/api/ai/chat` path used by the dashboard. `/workspace <workspace-id>` switches the active workspace after a membership check. Telegram never receives provider keys, private wallet material or data from another workspace.

For scheduled monitoring, call `POST /api/cron/market-monitor` from a trusted scheduler with the `x-moneta-cron-secret` header set to `MONETA_CRON_SECRET`. The route uses the server-only service role and deduplicates alert events; it must never be exposed without that secret.

See [Privy and Supabase auth setup](./PRIVY_SUPABASE_AUTH.md) for issuer configuration and the token flow. The UI reports when required public configuration is missing. Do not enter a wallet seed phrase or private key; Moneta only registers public addresses.

## Hosted Supabase

Link the CLI to the intended Supabase project, review the pending migration, then apply it with `supabase db push`. Deploy Moneta at a stable HTTPS origin, configure the production environment secrets, and register the Moneta issuer as a Custom OIDC provider in Supabase. Configure the production application's allowed web origin in Privy. Follow [Privy and Supabase auth setup](./PRIVY_SUPABASE_AUTH.md) to verify issuer discovery and JWKS before enabling sign-in.

The Supabase service-role key is server-only and must be restricted to the identity-provisioning RPC. Dashboard requests use the publishable key and short-lived user-scoped bridge tokens. RLS tests must pass against the target database before deploying financial tables or workspace data.

## Current deployment state

The repository is connected to the `moneta` Vercel project (`https://moneta-sand-mu.vercel.app`) under the `reinasboo` account. The Supabase CLI is linked to the healthy production project `moneta` in `eu-west-1` (ref `pgjqvdaizxxyjnqdmpxs`).

Production environment variables are configured in Vercel. All six schema migrations were applied on December 9, 2026, and the production Moneta OIDC issuer is registered in Supabase. A signed non-member token successfully queried the Data API with no workspace visibility. A rollback-only provisioning check verified new identity creation, NGN currency persistence, owner membership and isolation from another identity. The pgTAP CLI runner requires Docker, which is unavailable on this machine.

Review future migrations and apply them with `supabase db push --remote`. Preview environments need their own environment variables and auth origin configuration.
