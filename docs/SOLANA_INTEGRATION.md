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

## Public participant-outcomes research

The `/brief` research view is separate from authenticated wallet imports. For
a selected trending Solana pool, it requests CoinGecko Onchain pool details,
the newest 300 token trades across observed Solana pools, and token-wide hourly
OHLCV history. Readers can load older cursor pages in sequential batches, up
to a 30,000-record in-session processing cap. It groups the reported
`tx_from_address` values as
observed addresses; it does not claim that they represent distinct people or
that a signer is the economic owner of a swap.

The analysis identifies the pool's base token, classifies acquisition and
disposal from the trade's token addresses, combines same-direction routed fills,
and applies FIFO only to acquisitions and disposals observed for that address
in the loaded token-wide sample. Conflicting transactions and same-second
opposing flows are excluded. Remaining sample quantity is marked using a
token-wide hourly candle completed by the selected time, with an identified
selected-pool mark as fallback. A missing basis, mark, or source row remains
visible as unknown or excluded.

This is not a full launch history, wallet balance, or cross-pool PnL. Cursor
progress is not persisted across reloads. Earlier acquisitions beyond loaded
pages, other venues, transfers, fees, linked addresses, and unreturned history
are not reconstructed. The UI labels cross-event comparisons incomplete until
first observed acquisitions appear on both sides of the move. See
[Participant outcomes methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md).

See [CoinGecko integration](./COINGECKO_INTEGRATION.md),
[Evidence and provenance](./EVIDENCE_AND_PROVENANCE.md), and
[Known limitations](./KNOWN_LIMITATIONS.md).
