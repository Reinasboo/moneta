# Moneta interface

The interface follows section 11 of `vision_build_plan.md`: separate Personal and Business navigation, charcoal surfaces, warm off-white text, and a restrained champagne accent. Manrope is bundled locally under `public/fonts/` with its open-source license. The logo and interface icons are SVG components.

## Pages

Each navigation item has a direct, reloadable URL. Unknown modes and page names return a 404.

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

`/` opens the overview for the saved workspace. `/workspaces` manages workspaces; `/workspaces/[id]` manages a workspace and its wallets. `/account` manages the account. These routes retain the application's authentication and permission checks.

## Available interactions

- Overview values can be hidden locally with the privacy control.
- CoinGecko prices, search, global market figures, and seven-day history use the existing API routes.
- The overview price chart supports pointer inspection and left/right arrow keys.
- Selecting a market card opens the selected asset through an `asset` URL parameter.
- Wallet lists come from the active workspace. Lists can be searched and archived wallets included.
- Wallet links lead to the corresponding entry in workspace management, where balance and activity requests are available.
- Reports can export the real workspace wallet list as CSV. Spreadsheet formula prefixes are escaped.
- Settings link to existing account and workspace controls.
- Personal and Business route selection only loads a workspace of the matching type. It does not merge records between workspaces.

## Planned features

The navigation covers the product plan; it does not imply every planned backend capability is implemented. Combined historical portfolios, automatic reconciliation, investigations, AI chat, alerts, financial report generation, team invitations, and audit history are explicitly marked as unavailable. Suggested assistant questions fill the draft only; sending is disabled. No financial data or assistant answers are fabricated.

## Design and accessibility

`src/app/globals.css` owns the shared responsive theme. `src/lib/navigation.ts` owns the two navigation lists and page descriptions. Dashboard, workspace, and authentication screens use the same local typeface and icon set.

Navigation collapses to a labeled icon rail on small screens. Data tables scroll within their panels. Interactive controls have visible keyboard focus, navigation links have accessible names, forms have labels, and motion respects the reduced-motion preference.
