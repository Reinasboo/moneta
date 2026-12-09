# Solana wallet data

Moneta currently registers public Solana addresses and imports selected wallet
data through provider APIs. It is read-only and does not ask users to sign,
connect a private key, or share a seed phrase.

## Import flow

1. An authorized workspace member registers a base58-encoded public address.
2. An authorized import request enqueues a workspace-scoped job.
3. The worker requests CoinGecko balance pages (bounded to five pages of up to
   100 each) and recent provider-supported trades/transfers/PnL.
4. If configured and available, Helius may contribute native Solana activity.
5. The worker persists wallet snapshots, financial events, provider evidence,
   import job status, and a coverage object.

Imports are idempotent on provider event identity where available. Provider
limits and bounded worker behavior mean that the import is not a full
historical chain scan.

## Interpreting coverage

The snapshot records balance pagination, whether trades and transfers were
available, provider cursors, whether optional native Solana transfers were
included, and `fullHistory: false`. A job marked complete means the import
workflow completed; it does not mean every chain event or asset was recovered.

Native SOL transfers depend on optional Helius configuration and access.
Without that data, Moneta must leave native transfer coverage incomplete.
CoinGecko transfer coverage and recent trades do not constitute a complete
transaction ledger.

## Safety and supported scope

- Address validation checks public-key encoding; it does not verify ownership.
- Only supported Solana endpoints are enabled for wallet operations.
- Wallet reads are user-initiated or scheduled under server authorization.
- Provider-reported PnL remains explicitly distinguished from Moneta
  calculations.
- Unsupported networks, event types, tokens, NFTs, DeFi positions, and
  historical ranges must be disclosed rather than inferred.

See [CoinGecko integration](./COINGECKO_INTEGRATION.md),
[Evidence and provenance](./EVIDENCE_AND_PROVENANCE.md), and
[Known limitations](./KNOWN_LIMITATIONS.md).
