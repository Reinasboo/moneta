# Architecture

Moneta is a Next.js modular monolith. Route handlers centralize provider access
and authorization; Supabase Postgres stores workspace-scoped records under
row-level security (RLS). This document describes the repository architecture.
Deployment parity must be verified separately.

## System overview

```text
Browser
  ├─ Privy sign-in
  └─ Supabase publishable key + short-lived Moneta JWT
         │
         ▼
Next.js pages and API routes
  ├─ Public market APIs ───────── CoinGecko REST
  ├─ Authenticated wallet/import APIs ─ CoinGecko + optional Helius
  ├─ Historical/current FX ────── Frankfurter
  ├─ AI, report, team, alert, and finance workflows
  └─ Supabase Postgres / Data API / RLS
```

## Request flows

### Public market data

`/api/markets`, `/api/global`, `/api/search`, `/api/categories`, and
`/api/history/[coinId]` validate and normalize market data through the shared
CoinGecko library. Market responses are separate from workspace wallet data.
Historical charts can be converted to the reporting currency with historical
Frankfurter reference rates. Optional `/api/market-stream` access is
authenticated, bounded, and requires the relevant CoinGecko streaming access.

### Identity and workspace reads

Privy authenticates end users. `POST /api/auth/supabase-token` validates the
Privy token with Privy's public app JWKS, maps its identity to Moneta's internal
UUID, then issues a short-lived ES256 token. Supabase validates that token
through Moneta's public OIDC discovery and JWKS endpoints. Browser queries use
the publishable key and rely on `auth.uid()`-based RLS.

The Supabase service-role key is server-only. It is used by narrowly scoped
server workflows such as identity provisioning and background imports, not
ordinary browser queries.

### Wallet import and financial records

The wallet registry stores public addresses and labels; it does not prove
ownership. An authorized import enqueues work in `ingestion_jobs`. A bounded
worker reads supported CoinGecko balances, trades, transfers, and provider PnL,
may add native activity through optional Helius, then persists
`wallet_snapshots`, `financial_events`, coverage, and job status.

Finance summaries use the latest snapshot per active wallet and expose
partial/missing coverage. Review actions record classification decisions with
reasons. Reports store a source snapshot and method version; CSV/PDF downloads
are generated from that snapshot. These features do not create a complete
historical ledger or audited accounting statements.

### Monitoring and delivery

Vercel Cron schedules wallet refreshes and market alert evaluation. Import
workers use bounded retry behavior; market alerts persist deduplicated events.
This is not a guaranteed push-notification service. A signed CoinGecko webhook
route can accept configured provider events. Live market streaming has a
bounded session and uses database leases to limit concurrent access.

### AI

AI routes authorize the workspace, apply server policy and configured model
allow-lists, then retrieve permitted evidence. Models are not granted database
credentials or provider secrets. The assistant is read-only and model
availability/data-handling terms depend on the configured provider.

## Persistence domains

Migrations define profiles, workspaces, members, organizations, wallet
registry/audit, Privy identity mappings, AI preferences/memory/conversations,
Telegram links, alerts, investigations, reports, API usage, invitations,
wallet-import jobs/snapshots/events/classification reviews, market webhook
updates, and live-stream leases. See [Database schema](./DATABASE_SCHEMA.md).

## Core trust boundaries

- Provider credentials never enter the browser bundle.
- Every private request must be scoped to an authenticated user and workspace.
- RLS remains authoritative even when the UI hides or disables an action.
- Provider data and user-reviewed classifications remain distinguishable.
- Missing prices, stale results, partial coverage, and unavailable providers
  must not be presented as complete or zero-valued data.
- USD is the source denomination for CoinGecko wallet values; display
  conversion does not rewrite provider evidence.

## Deployment boundary

On 9 December 2026, all ten migrations through `20261209210000_team_access.sql` were applied to the linked production project. Rollback-only SQL checks verified provisioning, import deduplication, classification review history and cross-workspace access denial. Recheck remote history for each subsequent release.

See [Security model](./SECURITY_MODEL.md), [Operations](./OPERATIONS.md), and
[Known limitations](./KNOWN_LIMITATIONS.md).
