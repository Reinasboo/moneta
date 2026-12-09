# Interface and workflows

The interface supports two workspace modes with direct, reloadable URLs. The
route map is owned by `src/lib/navigation.ts`; page behavior is implemented in
`src/app/components/dashboard.tsx` and `workspace-page.tsx`.

## Routes

| Personal | URL |
| --- | --- |
| Overview | `/personal/overview` |
| My wallets | `/personal/wallets` |
| Activity | `/personal/activity` |
| Portfolio | `/personal/portfolio` |
| Markets | `/personal/markets` |
| Research | `/personal/research` |
| Ask Moneta | `/personal/assistant` |
| Reports | `/personal/reports` |
| Alerts | `/personal/alerts` |
| Settings | `/personal/settings` |

| Business | URL |
| --- | --- |
| Overview | `/business/overview` |
| Treasury | `/business/treasury` |
| Wallet directory | `/business/wallets` |
| Transactions | `/business/transactions` |
| Reconciliation | `/business/reconciliation` |
| Market intelligence | `/business/markets` |
| Investigations | `/business/investigations` |
| AI finance | `/business/assistant` |
| Reports | `/business/reports` |
| Team | `/business/team` |
| Audit log | `/business/audit-log` |
| Organisation settings | `/business/settings` |

`/` opens the overview for the selected workspace. `/workspaces` selects or
creates workspaces; `/workspaces/[id]` manages the selected workspace and
wallet registry; `/account` manages account settings. The public `/brief` route
is the participant-outcomes research view.

## What users can do

- Inspect CoinGecko market data, search assets, view a historical chart, and
  (when configured) open a bounded authenticated live-price stream.
- Choose a trending Solana pool, load older trade pages when needed, move
  through the bounded sample, compare first-observed entry cohorts and
  observed positions, and inspect public transaction evidence at `/brief` or
  in Markets. Cross-event comparisons are marked incomplete until both sides
  are represented.
- Select a workspace reporting currency. Current USD market/wallet values use
  the latest Frankfurter reference rate; market history uses historical rates.
  CoinGecko percentage changes remain USD-denominated.
- Register public Solana addresses, request wallet imports, and inspect
  snapshots and supported activity with coverage status.
- Review imported event classifications with a reason; candidate transfer
  matching is not equivalent to confirmation.
- Create workspace reports and download CSV/PDF snapshots.
- Manage price, percentage, and volume alerts whose events are created by the
  configured market-monitor schedule.
- Save evidence-aware investigation records, ask read-only AI questions, and
  manage workspace invitation flow.

Each feature depends on authentication, required migrations, provider
configuration, and (where applicable) cron setup. An empty or partial state
should be understood as data state, not evidence that the underlying chain has
no activity.

## Accessibility and design

`src/app/globals.css` contains shared responsive styles. The UI uses a local
font and the shared icon system. Navigation and form controls have labels and
visible focus styles; charts support keyboard inspection; tables remain
scrollable at narrow widths; motion respects reduced-motion settings. Preserve
these behaviors when changing page composition.

## UI truthfulness requirements

- Show source, currency, timestamp, and coverage where a number might otherwise
  be mistaken for a complete financial result.
- Never display a USD amount with a local-currency symbol when FX is missing.
- Identify provider-reported PnL as provider data, not Moneta accounting.
- Avoid describing a public wallet as owned or verified.
- Describe the public research participant key as an observed transaction
  address, not a person; keep sample and historical-mark limitations visible.
- Mark unavailable features as unavailable rather than rendering mock results.

See [Judge guide](./HACKATHON_JUDGE_GUIDE.md) for a recommended walkthrough and
[Known limitations](./KNOWN_LIMITATIONS.md) for the current boundaries.
