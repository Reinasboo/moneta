# Reconciliation rules

Reconciliation is evidence-led review, not automatic bookkeeping. A candidate
internal transfer must not be accepted solely because two movements have the
same amount.

## Matching evidence

A candidate should agree on:

- same workspace;
- same network and asset;
- equal quantity at the supported precision;
- opposite movement directions;
- different registered wallets; and
- timestamps within the caller's bounded matching window.

The result is a suggestion with an evidence tuple. It is not a confirmed
transaction, does not alter source provider records, and must remain reversible
until an authorized person reviews it.

## Financial treatment

An approved internal transfer moves value between a workspace's own wallets;
it is not operating income or expense. If either endpoint is unknown, the
movement remains unclassified until supported by additional evidence.

The current import path labels transfers as internal only when both transfer
addresses are registered to the same workspace; other transfers remain
unclassified. Native activity coverage depends on optional provider support.
See [Transaction classification](./TRANSACTION_CLASSIFICATION.md) and
[Financial methodology](./FINANCIAL_METHODOLOGY.md).
