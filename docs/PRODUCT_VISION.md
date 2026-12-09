# Moneta product vision

## North star

Moneta helps people and small finance teams understand what they hold across
public Solana wallets, how the market context is changing, and what the
available data can—and cannot—support as a financial conclusion.

For the CoinGecko Solana Longtail Hackathon, Moneta's product bet is that
long-tail asset intelligence becomes more useful when it is connected to
wallet holdings, activity, review, and evidence-aware reporting rather than
being presented as a stand-alone price feed.

## The problem

Crypto market pages are good at showing assets and prices. Wallet explorers are
good at showing chain records. Neither alone gives an individual or small team
a reliable operational view of the assets in its wallets, the completeness of
the data, or the work required to interpret movements.

Users need to separate:

- a market quote from an amount they could actually execute;
- an imported snapshot from complete history;
- a provider's PnL from Moneta's own calculation;
- an internal transfer from income or expense;
- a missing value from zero;
- a USD amount from a local-currency estimate based on a dated FX reference.

## Product promise

Moneta joins market context and read-only wallet evidence in one workspace,
then makes provenance, freshness, method, and uncertainty inspectable. It
supports Personal and Business spaces without implying that an unverified
address belongs to the signed-in user.

The value is not "all crypto, perfectly accounted for." It is a trustworthy
workflow that distinguishes what is known, what is partial, and what still
needs human review.

## Primary users and jobs

### Personal

- Discover a long-tail asset and inspect current and historical market data.
- Register public Solana addresses and view imported token balances/activity.
- Understand source and coverage before relying on a number.
- Ask read-only questions about permitted wallet and market evidence.

### Business

- Keep treasury wallets, organization records, and roles in a separate
  workspace.
- Import wallet evidence, classify movements, and review internal-transfer
  candidates.
- Save and export a time-stamped holdings/activity snapshot.
- Create market threshold rules and investigate changes with evidence.

## Principles

1. **Evidence before assertion.** Important financial claims include source,
   observation time, method, or an explicit limitation.
2. **Partial is a first-class state.** Never turn unknown, stale, unsupported,
   or unavailable into zero or "complete."
3. **Read-only by default.** Moneta does not sign transactions or custody funds.
4. **Financial logic is deterministic.** Models can explain; they must not
   invent prices, arithmetic, events, or permissions.
5. **Human review for ambiguity.** Classifications and transfer matching remain
   reviewable and reversible.
6. **Workspace isolation.** Personal and business information must not be
   combined without an explicit, authorized workflow.
7. **Market context is not execution advice.** Liquidity and reference prices
   are evidence, not guaranteed fills.

## Non-goals for the current release

- Custody, signing, trading, payments, or exchange execution.
- A complete Solana indexer or full historical wallet ledger.
- Audited accounting, tax reporting, or jurisdiction-specific financial
  statements.
- Guaranteed price discovery, executable liquidity, or investment advice.
- Treating every planned route or provider endpoint as fully implemented.

## How to read status

The [Product requirements](./PRODUCT_REQUIREMENTS.md) and
[CoinGecko capability matrix](./COINGECKO_CAPABILITY_MATRIX.md) describe
implemented boundaries. The [vision build plan](../vision_build_plan.md) is a
broader aspirational plan. The
[judge guide](./HACKATHON_JUDGE_GUIDE.md) describes the demo narrative; the
[operations runbook](./OPERATIONS.md) explains how to verify that a capability
is enabled in the target deployment.
