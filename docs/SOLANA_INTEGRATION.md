# Solana integration

Moneta currently validates Solana public keys and uses CoinGecko's verified Solana wallet endpoints for balances, recent trades, token transfers and provider-reported PnL. Wallet access is read-only. Native SOL transfers are not claimed as complete because the provider transfer endpoint does not include them. Solana RPC/Helius decoding remains an explicit follow-on integration.
