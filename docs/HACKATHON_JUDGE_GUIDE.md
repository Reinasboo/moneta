# Moneta | judge guide

**Track:** Analytics, Data & Media ? **Reviewed:** 9 December 2026

[Submission brief and demo script](./HACKATHON_SUBMISSION.md) ? [Official track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) ? [Live application](https://moneta-sand-mu.vercel.app)

## The product in one sentence

Moneta turns CoinGecko market context and read-only Solana wallet data into
workspace-scoped financial records that people can inspect, classify, and
export without giving the app custody of their funds.

## Why it exists

Long-tail tokens and on-chain activity are difficult to understand when price
discovery, wallet balances, activity history, and finance workflows live in
separate tools. A raw token list does not answer practical questions: what is
held, which wallet holds it, how current is the data, what activity is
unclassified, or whether a reported value is complete.

Moneta connects those steps. It uses CoinGecko market and Solana wallet data as
evidence, preserves the provider and observation context, and makes data gaps
visible instead of presenting a partial import as a complete financial
picture.

## Who it is for

- **Individuals** who want a read-only view of their public Solana wallets,
  holdings, activity, and relevant market context.
- **Small finance teams** that need separate workspaces, wallet labels,
  reviewable activity, reporting snapshots, and role-based access.

## Judge walkthrough

Use an authenticated demo account and a public Solana address intended for
testing. Never enter a seed phrase or private key.

1. **Start at Overview.** Show the CoinGecko market snapshot and explain that
   market quotes and wallet valuations have separate sources and freshness.
2. **Open Markets or Research.** Search for an asset, inspect market data, and
   open its historical price chart. The workspace reporting currency is a
   display conversion; percentage changes remain USD-denominated.
3. **Open the wallet directory.** Add or select a public Solana address. The
   wallet is a registry entry, not proof of ownership.
4. **Import wallet data.** Queue an import and inspect its holdings and recent
   provider-supported activity. Explain which fields were imported and what
   the coverage status does not include.
5. **Review activity.** Show the transaction category and the review workflow.
   An internal transfer must not be inferred from equal amounts alone; matching
   requires supporting wallet, asset, direction, and time evidence.
6. **Create a report snapshot.** Download CSV or PDF and point out that it
   preserves the snapshot's source data and coverage status.
7. **Optional: show Alerts, Investigations, or Team.** Explain that alerts
   require the configured scheduled monitor, investigations summarize the
   available evidence rather than proving causality, and invitation tokens
   must be delivered through an approved out-of-band channel.

If a demo has no suitable live wallet data, use the public-market portions of
the product and explain the missing integration/configuration. Do not seed
fabricated balances or describe an empty state as a successful wallet import.

## What is technically distinctive

- **CoinGecko is a data source, not a decorative ticker.** Market discovery,
  market context, price history, Solana wallet balances, supported recent
  trades/transfers, and provider-reported wallet PnL feed product workflows.
- **Coverage is explicit.** Imports record snapshots and coverage metadata;
  supported windows and pagination do not imply a complete historical ledger.
- **Evidence stays attached to the conclusion.** Wallet events retain provider
  payload/evidence metadata, and financial snapshots identify their method and
  completeness state.
- **Financial calculations are separated from prose.** Decimal-string
  operations and versioned methods are used where implemented. Unknown prices,
  unsupported events, and partial imports are not silently converted to zero.
- **No custody.** Moneta reads public addresses. It does not request signing
  authority, private keys, or seed phrases.
- **Workspace isolation.** Privy identity is bridged to a short-lived Moneta
  token; Supabase RLS scopes persisted records to workspace membership.

## How to interpret the product

| The interface shows | What it means | What it does not mean |
| --- | --- | --- |
| CoinGecko market price | A provider quote observed/cached for the market route | An executable fill price or guaranteed liquidity |
| Imported wallet value | Priced token values from the latest available wallet snapshot | Complete net worth, historical performance, or a full chain ledger |
| Provider wallet PnL | A CoinGecko-reported measure with provider provenance | Moneta-calculated or audited accounting PnL |
| Local-currency amount | A USD source amount converted with a Frankfurter daily reference rate | A real-time FX quote or transaction settlement amount |
| Investigation finding | A reproducible summary of currently available evidence | Causation or proof beyond the cited source data |
| Alert rule | A persisted threshold evaluated by the scheduled monitor | A guaranteed notification or real-time execution trigger |

## Trust and safety boundaries

- Privy handles user sign-in; Supabase stores workspace data and enforces RLS.
- The browser receives no provider secret or service-role key.
- A public wallet address can be queried without proving address ownership.
- AI output is read-only and can fail independently of market and wallet
  features. It must not be treated as financial, tax, or legal advice.
- Provider availability, plan entitlements, wallet coverage, historical
  completeness, and FX reference dates can change.

## What is implemented versus what needs qualification

The repository includes routes and UI for wallet imports, finance summaries,
review, reports, alerts, investigations, team invitations, market data, and
bounded live market streaming. A code path is not by itself proof that a
feature is enabled in the demo deployment. Some workflows depend on production
environment variables, database migrations, CoinGecko entitlements, optional
Helius configuration, and scheduled jobs.

Before a judging session, the operator should run the checklist in
[Operations](./OPERATIONS.md), verify the deployment's migration level, and
use the [capability matrix](./COINGECKO_CAPABILITY_MATRIX.md) for provider
claims. Known boundaries are collected in [Known limitations](./KNOWN_LIMITATIONS.md).

## Hackathon framing

Moneta is built for the CoinGecko Solana Longtail Hackathon: its product focus
is turning long-tail asset and wallet data into an understandable, reviewable
workflow rather than merely showing a price. This guide describes Moneta's
design intent and current implementation; it does not claim endorsement by
CoinGecko or compliance with any judging criterion not published by the
organizer.
