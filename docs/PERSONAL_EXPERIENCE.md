# Personal experience

The Personal workspace is for an individual who wants to inspect public
Solana-wallet data alongside relevant CoinGecko market context without giving
Moneta authority over their funds.

## Main tasks

- Explore an asset through markets, search, price history, and global context.
- Register public wallet addresses and see wallet labels/status.
- Queue an import and inspect the latest supported holdings/activity.
- Review amounts in the workspace reporting currency when FX is available.
- Ask read-only questions about permitted wallet and market evidence.
- Create reports and price/market alert rules.

## Boundaries users should understand

Wallet registration is not ownership verification. Imported snapshots are
provider-limited and may be partial; an empty record is not proof of no on-chain
activity. Provider PnL is not Moneta's accounting result. FX is a daily
reference conversion, not a transaction rate. The app does not sign, move, or
custody funds.

The route list is in [Interface](./INTERFACE.md). For demo steps and precise
data interpretation, see the [Judge guide](./HACKATHON_JUDGE_GUIDE.md).
