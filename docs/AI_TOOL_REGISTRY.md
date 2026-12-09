# AI retrieval registry

The chat route selects evidence through application code. This table describes available retrieval services; it is not a list of tools the model can independently execute.

| Service | Evidence | Access boundary |
| --- | --- | --- |
| `getGlobalMarketOverview` | Market capitalization, volume and aggregate movement | Public provider data |
| `searchCoins` | Candidate asset identities | Bounded public search |
| `getPlatformCapability` / `normalizeResearch` | Selected research rows from the capability registry | Validated inputs; chat selects a bounded subset |
| `getWorkspaceFinance` | Persisted holdings, activity, source coverage and totals | Authenticated workspace membership and RLS |
| Conversation and memory queries | Recent messages, personal instructions and permitted memories | User scope plus matching workspace |

The broader [65-capability research registry](./COINGECKO_CAPABILITY_MATRIX.md) is accessible through the research workbench. Its presence does not mean chat automatically selects every capability. Reports, reviews, invitations and alerts have dedicated application routes; the assistant has no fund-transfer or transaction-signing tool.

Implementation: `src/app/api/ai/chat/route.ts`, `src/lib/coingecko-platform.ts`, `src/lib/workspace-finance.ts`.
