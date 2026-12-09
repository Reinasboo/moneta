# Testing strategy

Testing is layered. Passing unit tests does not establish that production
credentials, Supabase RLS, CoinGecko entitlements, schedulers, or optional
providers are configured correctly.

## Local release gates

```powershell
npm ci
npm run typecheck
npm test
npm run build
```

`npm test` uses `tsx --test tests/*.test.ts`. Tests cover CoinGecko
normalization and provider errors, wallet data, financial decimal/FIFO/partial
states, transfer evidence, FX parsing/conversion, AI policy/model gating,
Privy JWT verification, platform intelligence, and Solana public-key
validation.

## Database and authorization

With Docker available and a local Supabase stack configured:

```powershell
supabase start
supabase db reset
supabase test db
```

Database tests exercise workspace isolation and identity constraints. New
workspace-owned tables or RPCs require tests for non-members, every relevant
role, cross-workspace access, malformed input, and unauthorized writes. Before
production, compare migration history and run the test suite against a
representative database.

## Integration checks

For an approved non-production deployment, verify:

1. Privy sign-in and Moneta issuer discovery/JWKS.
2. Authenticated workspace read/write and cross-workspace isolation.
3. CoinGecko public market routes and one authorized wallet request.
4. Wallet import job, snapshot, coverage, and retry/failure behavior.
5. Frankfurter current and historical rates; confirm missing-rate behavior.
6. Report CSV/PDF, activity review, and alert monitor.
7. Scheduled routes with the intended cron secret.
8. Optional Helius, live stream, AI, Telegram, or webhook only when enabled.

Do not use a personal wallet or production secret as a test fixture. Avoid
logging provider responses that contain unnecessary personal data.

## Evidence reporting

The 9 December 2026 application release passed 37 automated tests, TypeScript checking and a Next.js production build. Controlled provider verification succeeded for 64 of 65 registered REST capabilities; a separate WebSocket probe received a live update. See the [response evidence](./evidence/coingecko-verification.json).

Production checks in `scripts/verify-workspace-provisioning.sql` and `scripts/verify-import-isolation.sql` ran with rollback-only records. They verified provisioning, ownership, import deduplication, classification history and cross-workspace denial. The local pgTAP suite was not run because Docker was unavailable. A nonempty live-wallet import and a complete signed-in browser walkthrough remain separate verification tasks.


When reporting a test result, record the command, commit or worktree state,
environment (local/preview/production), date, and any skipped dependencies.
Keep credentials out of test output. A provider HTTP 200 confirms only the
specific request tested; it does not prove complete coverage or general
availability.

See [Operations](./OPERATIONS.md) for release and pre-demo verification.
