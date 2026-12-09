# Product requirements and release boundary

This document describes repository capabilities, not a promise that every
capability is enabled in a particular deployment. Check remote migrations,
provider credentials, scheduler configuration, and the
[operations runbook](./OPERATIONS.md) before a demo or release.

## Product priority

Moneta's research direction is to measure the distribution of outcomes among
observed participants in a Solana market—not to publish another generic brief
or liquidity dashboard. The current `/brief` prototype uses a bounded sample
of public token trades and exposes the cohort definition, calculations, source
records, and missing coverage. See the
[participant outcomes methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md).

## Current user-visible capabilities

| Area | Implemented behavior | Boundary |
| --- | --- | --- |
| Identity and workspace | Privy sign-in, Moneta token bridge, Personal/Business workspaces, member-scoped Supabase records | Requires configured Privy, public Moneta OIDC issuer, Supabase, and deployed migrations |
| Participant outcomes | Select a trending Solana pool to identify a token, load cursor-paginated trade pages across observed pools, compare first-entry groups around a measured hourly price move, and inspect transaction/pool evidence | In-session 30,000-record cap; no persistent backfill; comparisons are incomplete until both event sides are observed; not launch history, all venues, identified people, or complete wallet PnL |
| Market research | CoinGecko market list, global context, search, categories, history; optional authenticated live stream and capability exploration | Provider access and live streaming depend on CoinGecko plan/configuration; quotes are not executable prices |
| Wallet registry | Register, label, archive, and inspect public Solana addresses | Registry does not prove address ownership |
| Wallet imports | Queue imports of provider-supported balances, trades, transfers, and provider PnL; persist snapshots, events, coverage, and job status | Not a complete chain indexer or full historical ledger; optional Helius native activity may be unavailable |
| Finance review | Summarize latest imported token values; inspect and reclassify activity with a reason | Snapshot valuation is not complete net worth, historical performance, or accounting advice |
| Reporting currency | Convert USD source values for display using dated Frankfurter reference rates | Daily reference FX only; conversion can be unavailable; source records remain USD |
| Reports | Persist a workspace-scoped snapshot and download CSV/PDF | Reports reflect imported data and its completeness; they are not audited statements |
| Alerts | Persist, pause, and delete price, percentage, and volume rules; scheduled monitor records deduplicated events | Requires cron configuration; current monitor does not deliver push/email notifications |
| Investigations | Persist a question, available wallet/market findings, evidence manifest, calculations, and limitations | An investigation records evidence; it does not prove causation |
| Team | List members, create one-time hashed invitation tokens, and accept a valid invitation | Delivery is out-of-band; don't share the raw token in an untrusted channel |
| AI | Authenticated read-only assistant with workspace scope and configured model allow-list | Model provider availability/data terms apply; answers are not professional advice |

## Cross-cutting acceptance requirements

- Every workspace-owned query and mutation must be authorized for that
  workspace; database RLS is a required defense, not a UI convenience.
- Provider data must be normalized and validated before it reaches a financial
  view.
- Participant results must identify the sampled pool, time window, cohort
  boundary, source records, calculation method, and excluded/unknown values.
- A historical position may only use a price observed at or before the selected
  point in the timeline.
- Addresses must remain public-address identifiers; do not infer human identity
  or common ownership.
- A number must retain its denomination, source, timestamp, and coverage
  context.
- Incomplete imports and missing prices must be explicit, not disguised as
  complete or zero-valued results.
- User-controlled records and imported records must remain distinguishable.
- Financial review and export actions must not grant custody or signing
  authority.

## Out of scope until separately designed and verified

Full-history reconstruction, complete portfolio performance, audited PnL,
tax/accounting compliance, all Solana transaction types, non-Solana wallet
support, execution/liquidity guarantees, and automated notification delivery
are not implied by the interface or roadmap.

## Related documentation

- [Vision](./PRODUCT_VISION.md)
- [Interface and route behavior](./INTERFACE.md)
- [Evidence and provenance](./EVIDENCE_AND_PROVENANCE.md)
- [Known limitations](./KNOWN_LIMITATIONS.md)
- [Judge guide](./HACKATHON_JUDGE_GUIDE.md)
