# Moneta · Long Tail submission brief

**Track:** Analytics, Data & Media with Coingecko Data  
**Project:** Moneta — Onchain Financial Intelligence  
**Prepared:** 9 December 2026  
**Live application:** [moneta-sand-mu.vercel.app](https://moneta-sand-mu.vercel.app)  
**Repository:** [Reinasboo/moneta](https://github.com/Reinasboo/moneta)

## One-line pitch

Moneta turns Solana wallet activity and long-tail market data into a financial workspace where people can understand holdings, review movements and export the evidence behind the numbers.

## The product story

A wallet shows assets. A market page shows prices. Moneta connects them to the questions an individual or finance team actually needs to answer: what is held, where it is held, which movements need review, and which source records support the result.

The Personal experience groups an individual's tracked wallets. Business adds a separate treasury workspace, team roles and review workflows. Both use the same financial services and retain the same source and calculation context.

## Why this track

The selected [Analytics, Data & Media track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) emphasizes useful interpretation of market data. Moneta's central output is an inspectable financial view and a saved report, rather than an order execution or custody service. The assistant supports that workflow; it is not the sole product.

The [official event page](https://superteam.fun/earn/hackathon/long-tail/) identifies the build window as 1–15 December and results as 22 December. The [Builder Kit](https://faint-thicket-5vqq.here.now/) states a submission cutoff of 15 December, 23:59 UTC. That is 16 December, 00:59 WAT in Lagos. Confirm the live listing when submitting.

## How CoinGecko API is used

CoinGecko supplies asset identity, market prices, historical series, categories, exchange and derivatives data, Solana token/pool research, holder information, RWAs, NFT collection markets and public treasury research. Wallet services retrieve balances, trades, transfers and provider-reported PnL.

The reusable integration layer validates inputs and normalizes provider responses. The research workbench covers 65 registered capabilities. A controlled verification sweep returned successful responses for 64; one top-trader lookup returned 404 for the sample token. The separate WebSocket probe received a live Bitcoin update. See the [capability matrix](./COINGECKO_CAPABILITY_MATRIX.md) and [recorded response evidence](./evidence/coingecko-verification.json).

## How Solana is used

Users register public Solana addresses. Imports retrieve their supported balances and activity, persist evidence and reconstruct financial events. Optional Helius indexing supplements native SOL transfers and transaction fees. Source records remain separate from human classification decisions. The application has no signing or fund-transfer workflow.

## What was built during the event window

The repository history records the platform implementation and subsequent work on 9 December 2026: authentication, workspace onboarding, reporting currency selection, verified market research, wallet imports, deterministic aggregation, review history, reports, monitoring, team invitations and the Overview routing correction. The original vision remains in [the build plan](../vision_build_plan.md); it is distinct from shipped scope.

## Three-minute demonstration

| Time | Action | Point to demonstrate |
| --- | --- | --- |
| 0:00–0:20 | Introduce the problem and open a workspace | One coherent view for a specific user |
| 0:20–0:55 | Research a Solana token and its pools | Long-tail data changes the investigation |
| 0:55–1:30 | Open imported holdings and activity | Wallet context, source timestamps and coverage |
| 1:30–2:00 | Review a movement | Internal transfers stay separate from income/expense; corrections retain a reason |
| 2:00–2:35 | Create and download a report | A useful output that preserves its source snapshot |
| 2:35–3:00 | Summarize the insight and architecture | CoinGecko, Solana and deterministic calculations form the product's core |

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
