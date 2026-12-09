# Testing strategy

`npm test` covers valuation, FIFO PnL, transfer matching, portfolio partial states, CoinGecko response validation, wallet parsing, Solana key validation and auth tokens. `npm run typecheck` and `npm run build -- --webpack` are required gates. Supabase SQL tests cover workspace isolation and Privy identity constraints.
