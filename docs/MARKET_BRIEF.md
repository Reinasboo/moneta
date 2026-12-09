# The Moneta Brief and Liquidity Watch

The public `/brief` page turns current Solana trending-pool observations into short stories. Markets and Research show the same experience inside the workspace; technical endpoint tools remain available under Advanced research tools.

## Reading and investigating

The brief presents three stories drawn from a bounded sample. Each story separates measured movement from interpretation, includes an observation timestamp and links to the provider's public chart. Liquidity Watch compares up to eight returned pools for the token, explains concentration within that sample and displays available daily closing prices. It does not imply exhaustive market coverage, executable liquidity or historical liquidity growth. Signed-in readers with a selected workspace see whether the token appears in their imported holdings; this context uses an authenticated request and never enters the shared URL.

The text is generated deterministically from provider fields. Missing prices or liquidity remain unavailable. The current source does not establish why prices moved, and Moneta does not invent a causal explanation.

## Following and sharing

Signed-in users can follow and unfollow a pool question. `followed_research` uses user-scoped RLS. Saved questions link back to fresh pool evidence. Follow currently means a saved research question that the user revisits; it does not send scheduled notifications or calculate a longitudinal change alert.

Public story links include only a pool address. They retrieve current evidence rather than freezing an article. They never include wallet holdings, private labels or workspace records. Public chart links open GeckoTerminal.

## Verification

The test suite covers missing values and descriptive rather than invented causal text. A live provider check on 9 December 2026 produced eight stories with token identities and a successful token-pool comparison response. Production build and request access must be checked for each release.

Further work includes historical liquidity observations, dated editions, saved exports and scheduled delivery. These are separate from the current public reading and saved-question workflows.
