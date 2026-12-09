# Moneta · Long Tail submission brief

**Track:** Analytics, Data & Media with Coingecko Data  
**Project:** Moneta — Participant outcomes beneath Solana market moves
**Prepared:** 9 December 2026  
**Live application:** [moneta-sand-mu.vercel.app](https://moneta-sand-mu.vercel.app)  
**Repository:** [Reinasboo/moneta](https://github.com/Reinasboo/moneta)

## One-line pitch

Moneta reconstructs what a Solana market did to its observed participants—not just what its price did.

## The product story

For a selected trending pool, Moneta groups observed transaction-origin addresses by first acquisition in a bounded trade sample. Readers move through time, compare earlier and later entrants, inspect FIFO-matched gains and remaining sample exposure, and open the public transactions behind each result. Unknown basis, missing marks, and sample boundaries remain visible.

The core research claim is deliberately modest: describe measurable outcomes among the observed addresses and records, without treating an address as a person or inferring causation. Personal and Business wallet workspaces remain platform capabilities, separate from the bounded public token-trade sample.

## Why this track

The selected [Analytics, Data & Media track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) emphasizes useful interpretation of market data. Moneta's central output is an inspectable distribution of participant outcomes, rather than another price-only view or generated market narrative. The app does not execute trades or take custody.

The [official event page](https://superteam.fun/earn/hackathon/long-tail/) identifies the build window as 1–15 December and results as 22 December. The [Builder Kit](https://faint-thicket-5vqq.here.now/) states a submission cutoff of 15 December, 23:59 UTC. That is 16 December, 00:59 WAT in Lagos. Confirm the live listing when submitting.

## How CoinGecko API is used

CoinGecko supplies trending Solana pool identity, pool details, the newest 300 token trades across observed Solana pools, token-wide hourly OHLCV marks, and broader market context. Readers can load older cursor pages in sequential batches, up to a 30,000-record in-session processing cap. Pages and cursor progress are not persisted, and this is not complete launch history or all-venue coverage. The UI warns when loaded trades do not bracket the measured move. Routed transaction ambiguity is excluded and reported. Other CoinGecko capabilities and supported wallet services remain available separately.

The reusable integration layer validates inputs and normalizes provider responses. The research workbench covers 65 registered capabilities. A controlled verification sweep returned successful responses for 64; one top-trader lookup returned 404 for the sample token. The separate WebSocket probe received a live Bitcoin update. See the [capability matrix](./COINGECKO_CAPABILITY_MATRIX.md) and [recorded response evidence](./evidence/coingecko-verification.json).

## How Solana is used

The public research view groups CoinGecko token trades by transaction-origin address, compares observed entry timing around the largest eligible hourly gain, and links to transaction and pool evidence. It does not infer beneficial ownership or link addresses. The separate wallet-import workflow retrieves provider-supported activity; optional Helius indexing supplements native SOL transfers and fees. The application has no signing or fund-transfer workflow.

## What was built during the event window

The repository history records the platform implementation and subsequent work on 9 December 2026: authentication, workspace onboarding, reporting currency selection, verified market research, wallet imports, deterministic aggregation, review history, reports, monitoring, team invitations and the Overview routing correction. The original vision remains in [the build plan](../vision_build_plan.md); it is distinct from shipped scope.

## Three-minute demonstration

| Time | Action | Point to demonstrate |
| --- | --- | --- |
| 0:00–0:20 | State the question and open `/brief` | A price chart is not a participant-outcome distribution |
| 0:20–0:50 | Choose a trending Solana pool | CoinGecko supplies market identity and the newest trade page |
| 0:50–1:25 | Move through the timeline and compare cohorts | First-observed entry, holding status, and position-size filters |
| 1:25–2:05 | Inspect an address and its transactions | FIFO matches, remaining sample exposure, unknown basis |
| 2:05–2:35 | Read the method and coverage disclosure | In-session page cap, hourly marks, incomplete event cohorts, addresses are not people |
| 2:35–3:00 | Explain what must improve next | Persistent historical indexing, multi-pool reconciliation, validated event cohorts |

## Submission materials

| Material | Status / location |
| --- | --- |
| Project name and pitch | Ready above |
| Live application | Linked above; verify the current release before recording |
| Reproducible setup and environment template | [README](../README.md), [.env.example](../.env.example) |
| Integration explanation | CoinGecko and Solana sections above |
| Public repository | URL supplied; confirm anonymous access before submission |
| Two to four product screenshots or GIFs | Required; capture from the final deployed build |
| Demo video, up to three minutes | Required; record and publish an accessible link |
| Team names and X handles | Project owner to supply |
| Final submission on Superteam Earn | Project owner to submit under the selected single track |

## Release evidence

The application passed 37 automated tests, TypeScript checking and a Next.js production build in this working session. Production SQL checks used rolled-back test records to verify provisioning, ownership, import deduplication, classification review history and cross-workspace access denial. These checks do not replace an independent audit.

## References

- [Official hackathon](https://superteam.fun/earn/hackathon/long-tail/)
- [Selected track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/)
- [Builder Kit](https://faint-thicket-5vqq.here.now/)
- [Judge walkthrough](./HACKATHON_JUDGE_GUIDE.md)
- [Operations and verification](./OPERATIONS.md)
