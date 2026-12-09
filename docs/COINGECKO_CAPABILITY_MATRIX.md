# CoinGecko capability matrix

**Verified:** 9 December 2026 ? **Audience:** judges, engineers and operators

The research workbench exposes 65 registered capabilities through an authenticated, server-side integration. The controlled REST sweep succeeded for 64 capabilities. One top-trader request returned 404 for the sample token; this does not establish that the endpoint is unavailable for every token.

[Recorded public responses](./evidence/coingecko-verification.json) contain endpoint identifiers, results and source samples. Credentials and personal wallet records are excluded. Rerun `npx tsx scripts/verify-coingecko.ts` with a configured server key to refresh the evidence; it makes provider requests and consumes credits.

## Research request results

| Capability | Endpoint | Recorded result |
| --- | --- | --- |
| `coin-search` | `/search` | verified |
| `coin-list` | `/coins/list` | verified |
| `coin-markets` | `/coins/markets` | verified |
| `coin-details` | `/coins/{assetId}` | verified |
| `coin-tickers` | `/coins/{assetId}/tickers` | verified |
| `coin-history` | `/coins/{assetId}/market_chart` | verified |
| `coin-ohlc` | `/coins/{assetId}/ohlc` | verified |
| `coin-historical-date` | `/coins/{assetId}/history` | verified |
| `new-coins` | `/coins/list/new` | verified |
| `gainers-losers` | `/coins/top_gainers_losers` | verified |
| `trending` | `/search/trending` | verified |
| `coin-screen` | `/coins/megafilter` | verified |
| `global-market` | `/global` | verified |
| `global-defi` | `/global/decentralized_finance_defi` | verified |
| `global-history` | `/global/market_cap_chart` | verified |
| `categories` | `/coins/categories` | verified |
| `category-list` | `/coins/categories/list` | verified |
| `exchanges` | `/exchanges` | verified |
| `exchange-details` | `/exchanges/{exchangeId}` | verified |
| `exchange-tickers` | `/exchanges/{exchangeId}/tickers` | verified |
| `exchange-history` | `/exchanges/{exchangeId}/volume_chart` | verified |
| `derivatives` | `/derivatives` | verified |
| `derivative-exchanges` | `/derivatives/exchanges` | verified |
| `derivative-details` | `/derivatives/exchanges/{exchangeId}` | verified |
| `derivative-underlyings` | `/derivatives/underlyings` | verified |
| `networks` | `/onchain/networks` | verified |
| `dexes` | `/onchain/networks/{network}/dexes` | verified |
| `pool-search` | `/onchain/search/pools` | verified |
| `onchain-pools` | `/onchain/networks/{network}/pools` | verified |
| `pool-details` | `/onchain/networks/{network}/pools/{address}` | verified |
| `pool-info` | `/onchain/networks/{network}/pools/{address}/info` | verified |
| `pool-ohlcv` | `/onchain/networks/{network}/pools/{address}/ohlcv/{timeframe}` | verified |
| `pool-trades` | `/onchain/networks/{network}/pools/{address}/trades` | verified |
| `pool-liquidity` | `/onchain/networks/{network}/pools/{address}/liquidity_events` | verified |
| `new-pools` | `/onchain/networks/{network}/new_pools` | verified |
| `trending-pools` | `/onchain/networks/{network}/trending_pools` | verified |
| `pool-screen` | `/onchain/pools/megafilter` | verified |
| `onchain-tokens` | `/onchain/networks/{network}/tokens/{address}` | verified |
| `security` | `/onchain/networks/{network}/tokens/{address}/info` | verified |
| `token-pools` | `/onchain/networks/{network}/tokens/{address}/pools` | verified |
| `token-prices` | `/onchain/simple/networks/{network}/token_price/{address}` | verified |
| `token-trades` | `/onchain/networks/{network}/tokens/{address}/trades` | verified |
| `token-ohlcv` | `/onchain/networks/{network}/tokens/{address}/ohlcv/{timeframe}` | verified |
| `holders` | `/onchain/networks/{network}/tokens/{address}/top_holders` | verified |
| `holder-history` | `/onchain/networks/{network}/tokens/{address}/holders_chart` | verified |
| `top-traders` | `/onchain/networks/{network}/tokens/{address}/top_traders` | 404 |
| `onchain-categories` | `/onchain/categories` | verified |
| `category-pools` | `/onchain/categories/{categoryId}/pools` | verified |
| `rwa` | `/rwas/markets` | verified |
| `rwa-list` | `/rwas/list` | verified |
| `rwa-details` | `/rwas/{assetId}` | verified |
| `rwa-tickers` | `/rwas/{assetId}/tickers` | verified |
| `rwa-history` | `/rwas/{assetId}/market_chart` | verified |
| `rwa-issuers` | `/rwas/issuers/list` | verified |
| `nft` | `/nfts/markets` | verified |
| `nft-list` | `/nfts/list` | verified |
| `nft-details` | `/nfts/{assetId}` | verified |
| `nft-history` | `/nfts/{assetId}/market_chart` | verified |
| `nft-tickers` | `/nfts/{assetId}/tickers` | verified |
| `public-treasuries` | `/companies/public_treasury/{assetId}` | verified |
| `government-treasuries` | `/governments/public_treasury/{assetId}` | verified |
| `treasury-entities` | `/entities/list` | verified |
| `treasury-details` | `/public_treasury/{entityId}` | verified |
| `treasury-history` | `/public_treasury/{entityId}/{assetId}/holding_chart` | verified |
| `treasury-transactions` | `/public_treasury/{entityId}/transaction_history` | verified |

## Separate integrations

| Integration | Verification | Product boundary |
| --- | --- | --- |
| Wallet balances, trades, transfers and PnL | Public System Program address probes returned 200 | Access verified; no nonempty historical wallet coverage claim |
| WebSocket price delivery | Separate probe received a live Bitcoin update | Authenticated SSE bridge, bounded sessions and global/user leases |
| CoinGecko webhooks | Signature verification and idempotent storage implemented | Provider activation and signing secret required; excluded from complimentary hackathon access |
| Native SOL activity | Helius public-address probe succeeded; synthetic amount/fee tests pass | Optional indexer; bounded activity window |

The registry is in `src/lib/coingecko-platform.ts`. Provider access is request-specific and can change with entitlement, rate limits and token coverage. Research output is not automatically a persisted financial ledger.

See [integration architecture](./COINGECKO_INTEGRATION.md), [financial methodology](./FINANCIAL_METHODOLOGY.md) and the [official track requirements](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/).
