# API usage budget

CoinGecko requests are centralised in `src/lib/coingecko.ts` and `src/lib/coingecko-platform.ts`. Market endpoints use 60–300 second cache windows; wallet and research endpoints are user initiated. The capability registry records endpoint family, freshness and status. API keys remain server-side. Production should persist `api_usage` and alert when workspace or plan budgets are approached.
