# Transaction classification

Imported activity is evidence, not an accounting conclusion. Source provider
payloads should remain distinguishable from a user's later review decision.

## Current categories

The finance review workflow accepts:

`income`, `expense`, `internal_transfer`, `trade`, `fee`, `reward`, `airdrop`,
`liquidity`, `nft`, and `unclassified`.

An unclassified event is a valid state. Do not force a category merely to make
a report look complete. Each classification review records a reason and is
performed through the authorized review RPC.

## Treatment principles

- Internal transfers are excluded from operating income/expense totals.
- Trades are not automatically equivalent to realized PnL.
- Fees, rewards, airdrops, liquidity events, NFTs, spam, and unknown events
  need explicit source evidence and a defined method before financial
  treatment.
- Provider-reported PnL is not a transaction classification.
- A reviewer decision does not prove that the underlying wallet address is
  owned by the workspace.

See [Reconciliation rules](./RECONCILIATION_RULES.md) and
[Financial methodology](./FINANCIAL_METHODOLOGY.md).
