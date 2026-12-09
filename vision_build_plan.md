MONETA
CURRENT PRODUCT DIRECTION — 9 December 2026
See what a market did to its participants.
Moneta's research direction is to reconstruct the distribution of outcomes
beneath Solana price charts from observed transaction records. The central
experience compares first-observed entry cohorts, matched gains, and remaining
sample exposure, while making source evidence, calculation, unknown basis, and
coverage inspectable.
The participant-outcomes implementation is an initial bounded prototype:
choose a trending Solana pool to identify its token, load cursor-paginated
token-wide provider trades across observed pools, and compare first-observed
entry with the largest eligible hourly price move. The in-session processor
caps its sample at 30,000 provider records; pages are not persistent. It
handles routed and same-second ambiguity conservatively, but does not
reconstruct a complete launch, all venues, wallet holdings, or people behind
addresses. Production provider access and deployment remain separate
verification steps.

The finance workspace below is retained as historical architecture and
platform context. It is not the current differentiating product thesis or a
commitment to complete every listed Personal/Business capability. The active
research milestones are: extend validated historical coverage; reconcile
trades across pools and transfers; validate event cohorts against fuller
history; publish reproducible evidence exports; then compare a user's own observed
activity only under explicit authorization and ownership caveats.

See docs/PRODUCT_VISION.md, docs/PARTICIPANT_OUTCOMES_METHODOLOGY.md,
docs/PRODUCT_REQUIREMENTS.md, and docs/KNOWN_LIMITATIONS.md for the current
direction and implemented boundary. Check docs/OPERATIONS.md for deployment
verification.
LEGACY PLATFORM VISION AND ARCHITECTURE
MONETA
Onchain Financial Intelligence
Understand your money. Understand your markets. Understand your financial position.
PersonalBusinessSolana-firstCoinGecko-poweredAI-native
Moneta is a financial intelligence platform for individuals and organisations operating in the digital asset economy.
It transforms blockchain activity, wallet data, token markets, liquidity, trading activity and financial records into a coherent understanding of money.
An individual uses Moneta to understand their personal finances, investments, portfolio performance and onchain activity.
A company uses Moneta to manage its treasury, reconcile financial activity, investigate movements, understand market exposure and produce reliable financial reports.
Both experiences are powered by one shared intelligence platform, with different account types, workflows, permissions and levels of sophistication.
Moneta is not simply a wallet tracker with an AI chatbot. It is a financial intelligence system built around the idea that blockchain data should become financially understandable and operationally useful.
1. The vision
1.1 The problem Moneta exists to solve
The digital asset economy has become increasingly sophisticated, but understanding its financial activity remains unnecessarily difficult.
People interact with wallets, exchanges, tokens, protocols, liquidity pools, NFTs, tokenised assets and financial markets. Their financial activity is distributed across different applications and data sources.
The available tools generally solve individual pieces of the problem.
A wallet shows balances.
A block explorer shows transactions.
A portfolio tracker shows asset values.
A market data platform shows prices and trading activity.
An accounting application records financial transactions.
A treasury dashboard shows organisational holdings.
But these systems do not necessarily explain how all those events fit together financially.
Consider a simple example.
A person starts with 5 SOL, swaps some for USDC, transfers funds to another wallet, deposits assets into a liquidity pool, receives rewards and later withdraws funds.
They might use several applications to understand this activity.
Yet they still struggle to answer:
What was my actual starting position?
How much did I spend?
How much did I earn?
What was the impact of my trading?
How much did I pay in fees?
What is my current financial position?
How did market conditions affect my portfolio?
Which assets have become more exposed to liquidity risk?
Now consider a company.
Its treasury operates across several wallets. It receives revenue, pays contractors, swaps assets, provides liquidity, holds reserves and occasionally moves funds between wallets.
The finance team needs to know which movements represent actual income or expenses, which are internal transfers, how the treasury has changed and whether all movements can be explained.
The problem is not a lack of blockchain data.
The problem is the lack of financial understanding built on top of that data.
1.2 The opportunity
Moneta aims to become the financial intelligence layer for the onchain economy.
It connects:
Wallet and transaction intelligence.
Asset and portfolio intelligence.
Market and liquidity intelligence.
Financial reconstruction and accounting.
AI-powered investigations.
Financial reporting and monitoring.
The platform turns disconnected financial activity into a continuous, structured financial picture.
1.3 The long-term ambition
Moneta should eventually be able to answer three classes of questions:
What happened?
Reconstruct financial events from wallet and market data.
What does it mean?
Explain the effect on financial position, performance, exposure and liquidity.
What should I pay attention to?
Identify unusual changes, relevant market developments, unexplained activity and financial conditions requiring investigation.
That is the difference between a dashboard and a financial intelligence platform.
2. Product structure: two experiences, one platform
Moneta has two account types.
Moneta Personal
Individuals
Your personal financial intelligence companion.
Moneta Business
Organisations
Your organisation’s financial intelligence workspace.
These are not two pricing tiers of the same dashboard.
They are two deliberately designed products with different users, financial questions, workflows and access controls.
2.1 Moneta Personal
Positioning: Understand your entire onchain financial life.
The personal experience is designed for anyone who owns or interacts with digital assets.
This includes:
Crypto holders.
Active traders.
DeFi users.
NFT collectors.
Onchain freelancers.
Individuals managing multiple wallets.
People exploring tokenised assets and digital markets.
The user should not need to understand blockchain explorers, token contracts or complicated financial terminology to use Moneta.
The application translates technical activity into understandable financial information.
Personal product objectives
Give users a consolidated picture of their financial position.
Reconstruct their financial activity.
Explain portfolio performance.
Help users research assets and markets.
Monitor relevant market developments.
Answer financial questions using evidence.
Produce useful personal financial reports.
2.2 Moneta Business
Positioning: Understand and manage your organisation’s onchain finances.
Business is designed for organisations that operate with digital assets.
Potential customers include:
Web3 startups.
DAOs and foundations.
Protocol teams.
Crypto-native agencies.
Trading organisations.
Digital asset investment companies.
Organisations managing operational funds onchain.
The product gives teams a central financial workspace for their treasury and onchain financial operations.
Business product objectives
Consolidate organisational wallets.
Reconstruct and classify organisational transactions.
Reconcile internal transfers.
Understand treasury valuation and performance.
Investigate unexplained movements.
Monitor asset, liquidity and market exposure.
Produce auditable financial reports.
Coordinate financial reviews across teams.
3. Account registration and workspace model
Moneta should use a workspace-based architecture.
A person registers once and can operate multiple workspaces.
Registration options
Personal account
Create an account.
Select Personal.
Set preferred currency.
Add a wallet address or connect a wallet.
Import supported financial activity.
Begin using the personal dashboard.
Business account
Create an account.
Select Business.
Enter organisation information.
Create an organisation workspace.
Set reporting currency and financial preferences.
Add organisational wallets.
Assign wallet purposes.
Invite team members.
Begin organisational financial analysis.
Multiple workspace support
A user can belong to several workspaces.
Example:
MONETA ACCOUNT
│
├── Personal Workspace
│   ├── Wallet A
│   ├── Wallet B
│   ├── Portfolio
│   ├── Transactions
│   └── Personal Reports
│
├── Acme Labs
│   ├── Treasury Wallet
│   ├── Payroll Wallet
│   ├── Operations Wallet
│   ├── Revenue Wallet
│   └── Finance Team
│
└── Project DAO
    ├── Treasury
    ├── Grants Wallet
    ├── Operations
    └── Finance Team
The user can switch workspaces without changing accounts.
Personal financial data must never be merged with organisational data by default.
A wallet address can be monitored in multiple workspaces, but its records, classifications, permissions and reports must remain separately scoped.
4. Moneta Personal: complete product vision
4.1 Personal home dashboard
The home dashboard should provide an immediate understanding of the user’s financial position.
Main dashboard elements
Net worth
Total tracked asset value.
Historical net worth.
Net worth changes over selected periods.
Asset distribution.
Supported wallet coverage.
Portfolio performance
Daily, weekly, monthly and custom-period performance.
Realised gains and losses where reliably calculable.
Unrealised gains and losses where cost basis is known.
Asset contribution to portfolio performance.
Historical valuation.
Financial activity
Incoming funds.
Outgoing funds.
Trading activity.
Internal transfers.
Network fees.
DeFi activity.
Unclassified events.
Market context
Global crypto market conditions.
Relevant asset price movements.
Market sector performance.
Significant changes in liquidity.
Relevant market alerts.
Every important number should have a way to inspect how it was calculated.
If the system cannot reliably determine a value, it must say so.
4.2 Wallet management
Users should be able to:
Add public wallet addresses.
Connect supported wallets.
Track multiple wallets.
Assign names and descriptions.
Categorise wallets.
Set a preferred display currency.
View individual wallet balances.
View combined balances.
Review wallet activity.
Remove or archive wallets.
Wallet access should be read-only unless a separate, explicitly authorised feature requires signing.
Moneta must never request seed phrases or private keys.
4.3 Financial activity and transaction intelligence
A blockchain transaction is not automatically a financial event.
Moneta must reconstruct the meaning of an activity.
For example:
Blockchain activity
Moneta interpretation
SOL transferred between owned wallets
Internal transfer
SOL swapped for USDC
Asset conversion
USDC received from another wallet
Incoming transfer, source unverified
Token sold
Asset disposal
Network fee charged
Transaction cost
Liquidity deposit
DeFi position contribution
Liquidity withdrawal
DeFi position withdrawal
Protocol reward received
Potential reward income
NFT purchase
Digital asset acquisition

Each classification should include:
Original transaction reference.
Network.
Wallet.
Timestamp.
Asset and quantity.
Historical valuation where available.
Classification.
Confidence.
Evidence.
User correction history.
A classification must be reversible and auditable.
4.4 Personal portfolio intelligence
Users should be able to understand what they own beyond the current dollar value.
Features:
Asset allocation.
Portfolio composition.
Historical price charts.
Market capitalisation.
Trading volume.
Supply information.
Relevant token metadata.
Asset categories.
Sector exposure.
Portfolio concentration.
Historical performance.
Asset comparisons.
Portfolio risk and liquidity insights
Where supported by CoinGecko data, Moneta should identify:
Low-liquidity assets.
Sudden liquidity declines.
Concentrated token ownership.
Abnormal trading activity.
Significant price changes.
Changes in market depth or pool conditions.
Relevant security indicators.
These are risk indicators, not guarantees that an asset is safe or unsafe.
4.5 Personal market research
This should be a full research environment, not a tiny market widget.
Users should be able to:
Search coins, tokens and markets.
Explore trending assets.
Discover new pools.
Browse token categories.
Compare assets.
Inspect historical prices.
Examine trading volume.
Inspect liquidity.
Explore CEX markets.
Explore derivatives market data.
Review holder and trader information where available.
Inspect token security information where supported.
A user should be able to move from an asset to its relevant markets, pools, historical data and available intelligence without jumping between external tools.
4.6 Personal financial assistant
This is a core product surface.
Users should interact with their own financial information through natural language.
Examples:
“How much is my portfolio worth?”
“What happened to my money this month?”
“How much have I lost trading?”
“Which assets contributed most to my losses?”
“Show my largest transactions.”
“Compare my portfolio with the overall crypto market.”
“Which of my assets have experienced the largest liquidity decline?”
“Research this token.”
“Explain why my portfolio changed over the last seven days.”
“Show me the history of this wallet.”
How the assistant should work
It should not merely generate responses from an LLM.
It should use structured tools to:
Understand the financial question.
Identify the relevant wallet, asset, market or reporting period.
Retrieve the required data.
Calculate the relevant figures.
Check data completeness.
Formulate an explanation.
Return the supporting records and sources.
It should show users:
What it found.
What data it used.
What it calculated.
What remains uncertain.
Which figures are estimates.
4.7 Personal alerts and monitoring
Users should be able to create alerts based on:
Asset prices.
Percentage price changes.
Trading volume.
Liquidity changes.
New pools.
Trending assets.
Wallet inflows and outflows.
Large transactions.
Token holder changes where supported.
Relevant market conditions.
Alerts should be personalised and configurable.
A user should be able to follow a token, wallet, category, pool or broader market condition.
4.8 Personal reports
The reporting environment should provide:
Monthly financial summaries.
Portfolio performance statements.
Income and outgoing transfer summaries.
Trading performance.
Asset allocation reports.
Wallet activity exports.
Fees and transaction costs.
Historical portfolio snapshots.
The reports should support CSV and PDF export, with clear valuation timestamps and calculation methodology.
4.9 Personal digital asset coverage
Moneta should not limit the personal experience to fungible tokens.
The product should support relevant CoinGecko data for:
Tokenised real-world assets.
NFT collections and markets.
Public treasury data.
Exchange markets.
Derivatives markets.
However, collection market data and a user’s actual NFT holdings are different things. The latter requires wallet-level ownership evidence and may require additional Solana or NFT indexing services.
5. Moneta Business: complete product vision
5.1 Business home dashboard
The Business dashboard should be designed around organisational financial health.
Primary metrics
Total treasury value.
Total assets by wallet.
Total assets by token.
Historical treasury performance.
Inflows and outflows.
Realised and unrealised PnL where supported.
Internal transfer reconciliation status.
Unclassified transactions.
Outstanding review items.
Market and liquidity exposure.
5.2 Organisational wallet directory
A company should be able to manage its wallet infrastructure.
Example:
Wallet
Purpose
Classification
Main treasury
Reserve holdings
Treasury
Operations
Daily spending
Operations
Payroll
Team payments
Payroll
Revenue
Incoming payments
Revenue
DeFi
Liquidity positions
Investment
Grants
Ecosystem funding
Grants

Wallets should support:
Labels.
Purpose.
Network.
Assigned owner.
Responsible department.
Wallet type.
Notes.
Reporting categories.
Active or archived status.
A company should be able to add new wallets without disrupting historical reports.
5.3 Automated financial reconstruction
This is one of the most important Business capabilities.
Moneta should reconstruct an organisation’s activity into financial events.
For example:
A company sends 10,000 USDC from its treasury wallet to its operations wallet.
The system should identify that this is likely an internal transfer if the two wallets belong to the same organisation.
It should not record 10,000 USDC as organisational income or expense.
Then the operations wallet pays a contractor.
That payment should be treated as an outgoing organisational expense, subject to classification and review.
Reconciliation capabilities
Identify likely internal transfers.
Match corresponding transactions.
Detect missing or unmatched transfers.
Classify asset conversions.
Calculate historical values.
Identify fees.
Detect unexplained outflows.
Support manual adjustments.
Track approval and correction history.
Matching should use multiple signals, not just equal amounts. These include transaction references, source and destination addresses, asset, quantity, time window and chain evidence.
5.4 Treasury intelligence
This should become one of Moneta Business’s strongest capabilities.
The platform should understand:
What the company owns.
Where its assets are located.
How those assets have changed in value.
Which assets account for most of the treasury.
How liquid the relevant markets are.
How market conditions have changed.
Which holdings have concentrated risk.
How DeFi positions contribute to treasury exposure.
Treasury intelligence examples
“How much of our treasury is held in assets with low available liquidity?”
“Which holdings contributed most to our treasury decline this month?”
“Compare our asset distribution with the previous quarter.”
“Show the DEX pools most relevant to our largest holdings.”
“Which assets have experienced the biggest changes in holder concentration?”
The system must distinguish an asset’s market liquidity from the amount the organisation could actually liquidate at a particular price.
5.5 Financial investigations
This is the Business equivalent of an intelligent financial operations department.
Example:
“Investigate why our treasury lost $12,000 in value this week.”
Moneta should:
Establish opening and closing wallet positions.
Calculate the change in asset quantities.
Retrieve historical market prices.
Separate price depreciation from asset outflows.
Identify swaps and other transactions.
Analyse relevant liquidity and trading conditions.
Identify unmatched or unexplained movements.
Generate a structured investigation.
Attach transaction and market evidence.
Allow the finance team to review and annotate the findings.
The result should not be a free-form AI explanation.
It should be a reproducible financial investigation.
5.6 Team collaboration
Business workspaces should support:
Organisation owners.
Administrators.
Finance managers.
Analysts.
Reviewers.
Read-only members.
Permissions must be granular.
For example:
A finance analyst may investigate transactions but not invite users.
A reviewer may approve classifications but not change organisation settings.
An owner may manage the workspace, members and billing.
5.7 Business reporting
The Business reporting system should generate:
Monthly financial closeout.
Treasury valuation statements.
Wallet movement reports.
Income and expense summaries.
Trading performance.
Reconciliation exceptions.
Unclassified transactions.
Asset exposure.
Liquidity analysis.
Historical treasury comparisons.
DeFi and RWA exposure reports where relevant.
Every report should preserve its underlying data snapshot, valuation methodology, generation time and review status.
5.8 Autonomous financial operations
Moneta should eventually perform recurring tasks without requiring a user to manually ask every question.
Examples:
Daily treasury summary.
Weekly unexplained movement review.
Monthly financial close.
Large outflow investigation.
Asset liquidity deterioration monitoring.
Market exposure summary.
Reconciliation exception notifications.
The agent should remain read-only by default. Any transaction execution, signing or treasury movement would require a separate explicit authorisation system and security design.
6. CoinGecko integration: a first-class product requirement
This is one of the most important parts of Moneta.
I want the engineering team to approach CoinGecko as a complete data ecosystem, not as a price API.
The integration should be a reusable data platform that powers both Personal and Business.
CoinGecko currently documents APIs for coins and tokens, historical charts, exchanges, derivatives, onchain DEXs, wallets, holders, traders, discovery, categories, global markets, RWAs, NFTs, public treasuries, streaming and webhooks. Coingecko API +1
6.1 CoinGecko capability inventory
The following is the required product integration inventory. The implementation team must resolve each item against the actual API documentation and the Moneta API key before marking it supported.
API family
Moneta Personal
Moneta Business
Coin list and metadata
Asset identification
Treasury asset registry
Coin search
Asset research
Treasury due diligence
Coin price
Personal valuation
Treasury valuation
Market data
Portfolio context
Treasury market context
Historical prices
Performance reconstruction
Historical treasury valuation
Market charts
Portfolio and asset analysis
Asset performance analysis
OHLC
Price analysis
Treasury market analysis
Coin categories
Sector exploration
Sector exposure
Category market data
Category performance
Treasury sector benchmarking
Global market
Market overview
Macro market context
Trending search
Discovery
Market monitoring
CEX listings and metadata
Exchange research
Exchange research
CEX tickers
Price comparison
Market venue monitoring
CEX historical data
Market analysis
Market analysis
Derivatives exchanges
Derivatives research
Market exposure monitoring
Derivatives tickers
Derivatives activity
Broader market monitoring
Onchain token search
Token research
Asset due diligence
Onchain token information
Token profile
Treasury asset profile
Onchain token prices
Asset monitoring
Treasury monitoring
Onchain pools
Pool discovery
Liquidity analysis
Pool details
Market research
Treasury liquidity analysis
Pool OHLCV
Charting
Asset market analysis
Onchain trades
Trading research
Market investigations
New pools
Discovery
Emerging market monitoring
Trending pools
Discovery
Market intelligence
Pool megafilter
Custom discovery
Treasury-relevant market screening
Wallet balances
Personal net worth
Organisational treasury
Wallet trades
Personal trading
Organisational trading
Wallet transfers
Personal movements
Reconciliation
Wallet PnL
Personal performance
Treasury performance
Top holders
Ownership research
Concentration monitoring
Historical holder trends
Ownership changes
Asset exposure changes
Top traders
Market participant research
Trading activity research
Token security
Asset risk research
Treasury asset risk research
RWA data
Tokenised asset research
RWA exposure monitoring
NFT data
Collection research
NFT asset research
Public treasuries
Public treasury research
Treasury benchmarking
WebSocket streams
Live market monitoring
Live treasury monitoring
Webhooks
Personal alerts
Business monitoring and alerts
MCP / agent integration
AI market research
AI financial operations

Important compatibility caveat
The fact that CoinGecko supports a network for onchain market data does not prove that every wallet, holder or security endpoint supports that same network.
For example, its current wallet product page lists major EVM networks, while its broader market API advertises much wider network coverage. Therefore, Moneta must validate Solana wallet endpoint support separately instead of assuming all 360+ market-data networks are available for wallet analytics. Coingecko +2
6.2 API capability implementation requirements
Each family must have:
A server-side API client.
Typed request and response schemas.
A documented endpoint registry.
A cache and refresh policy.
Usage and credit tracking.
Rate-limit handling.
Error handling and retry policies.
Network and endpoint compatibility records.
Product feature mappings.
Test fixtures from actual API responses.
Data provenance and timestamps.
API plan and cost considerations
The current published pricing lists:
Plan
Monthly credits
Rate limit
Relevant access
Demo
10,000
100/min
Limited API access
Basic
100,000
300/min
WebSocket and selected advanced access
Analyst
500,000
500/min
Advanced wallet and market capabilities
Lite
2 million
500/min
Higher usage
Pro
5 million
1,000/min
Higher usage and capabilities

The current pricing page also lists commercial licensing and other plan differences. Confirm the actual hackathon-issued entitlement and applicable terms before deployment. CoinGecko +2
A successful request generally consumes one credit, so Moneta must not repeatedly fetch identical data for every dashboard component. Coingecko Knowledge Base +1
6.3 How Moneta should use the data
The application should have a central CoinGecko integration service.
MONETA
  |
  v
COINGECKO INTEGRATION LAYER
  |
  +-- Coins & Tokens
  +-- Historical Data
  +-- Global Market
  +-- Categories
  +-- Exchanges
  +-- Derivatives
  +-- Onchain DEX
  +-- Wallet Intelligence
  +-- Holders & Traders
  +-- Security
  +-- RWAs
  +-- NFTs
  +-- Public Treasuries
  +-- WebSockets
  +-- Webhooks
  |
  v
NORMALISED DATA LAYER
  |
  +-- Assets
  +-- Markets
  +-- Wallet Holdings
  +-- Trades
  +-- Transfers
  +-- Prices
  +-- Pools
  +-- Holders
  +-- Treasury Data
  +-- Market Events
  |
  v
FINANCIAL INTELLIGENCE
  |
  +-- Personal Finance
  +-- Portfolio Analysis
  +-- Business Accounting
  +-- Treasury Analysis
  +-- Market Intelligence
  +-- AI Investigations
  +-- Reporting
The normalised data layer is important. It prevents the frontend and AI agents from becoming tightly coupled to CoinGecko’s raw response formats.
6.4 CoinGecko agent tools
The AI should have structured tools for each major data family.
Examples:
search_assets()
get_coin_market_data()
get_historical_prices()
get_global_market_data()
get_category_market_data()
get_exchange_markets()
get_derivatives_markets()

search_onchain_tokens()
get_token_details()
get_token_pools()
get_pool_ohlcv()
get_pool_trades()
get_new_pools()
get_trending_pools()
filter_pools()

get_wallet_balances()
get_wallet_trades()
get_wallet_transfers()
get_wallet_pnl()

get_token_holders()
get_holder_trends()
get_top_traders()
get_token_security()

get_rwa_markets()
get_nft_market_data()
get_public_treasuries()

subscribe_market_stream()
manage_webhook_alert()
These are Moneta’s internal tool contracts, not claims that CoinGecko exposes those exact function names.
Each tool should have a typed schema, access-control check, request validation and usage accounting.
The Personal agent must only access the user’s permitted personal workspace data. The Business agent must only access the selected organisation’s permitted data.
7. The technical architecture
Moneta should be built as a modular full-stack application, not a collection of loosely connected dashboards.
7.1 Recommended stack
Layer
Technology
Purpose
Frontend
Next.js + TypeScript
Application interface
Styling
Tailwind CSS
Design system
Components
Custom component system
Consistent premium UI
Charts
TradingView Lightweight Charts or suitable chart library
Financial visualisations
Server
Next.js server services or dedicated API service
Business logic
Database
Supabase PostgreSQL
Structured financial records
Authentication
Supabase Auth
User authentication
Authorisation
Supabase RLS + server-side policies
Workspace isolation
Realtime
Supabase Realtime where appropriate
Workspace updates
Background jobs
Durable job runner / queue
Imports, calculations, reports
Cache
Redis-compatible cache
API response caching
AI
Tool-calling LLM orchestration
Financial investigations
Blockchain
Solana RPC + Helius
Chain verification and decoding
Market data
CoinGecko API
Market, wallet and asset intelligence
File storage
Supabase Storage or equivalent
Reports and exports
Monitoring
Sentry + structured logs
Errors and reliability
Analytics
Product analytics platform
Usage and product performance

The initial deployment should favour simplicity. A modular monolith with clearly separated services is preferable to prematurely deploying many microservices.
7.2 Application modules
The backend should be separated into domain modules.
src/
  modules/
    auth/
    users/
    workspaces/
    memberships/
    billing/
    wallets/
    assets/
    transactions/
    market-data/
    coingecko/
    solana/
    portfolio/
    accounting/
    reconciliation/
    treasury/
    investigations/
    agents/
    alerts/
    reports/
    exports/
    audit/
    notifications/

  shared/
    database/
    security/
    validation/
    logging/
    cache/
    queues/
    permissions/
    errors/
    observability/
Each module should own its business rules and expose well-defined service interfaces.
7.3 Data ingestion architecture
Data retrieval must not depend on the user leaving a dashboard open.
The system needs background ingestion and scheduled processing.
flowchart TD
    A[User adds wallet or asset] --> B[Workspace validation]
    B --> C[Create ingestion job]
    C --> D[CoinGecko API]
    C --> E[Solana / Helius]
    D --> F[Raw response storage]
    E --> F
    F --> G[Normalisation]
    G --> H[Transaction reconstruction]
    G --> I[Market valuation]
    H --> J[Financial intelligence]
    I --> J
    J --> K[Personal or Business workspace]
    K --> L[Reports, alerts and AI]
The pipeline should support:
Initial historical import.
Incremental updates.
Retry after transient failure.
Cursor pagination.
Duplicate detection.
Idempotent processing.
Backfill jobs.
Reprocessing when classifications change.
Data freshness tracking.
Source conflict resolution.
7.4 Financial calculation engine
This is a critical system.
Do not let an LLM calculate the user’s net worth, PnL or financial statements from unstructured transaction descriptions.
Build deterministic calculation services.
Core calculation domains
Valuation engine
Quantity multiplied by price.
Historical price lookup.
Reporting currency conversion.
Missing-price handling.
Valuation timestamp.
Price source and confidence.
Portfolio engine
Current asset allocation.
Historical portfolio value.
Asset contribution to performance.
Concentration.
Realised and unrealised PnL where the data permits.
Transaction engine
Event reconstruction.
Transfer matching.
Swap identification.
Fee calculation.
Classification confidence.
Duplicate prevention.
Business accounting engine
Organisational chart of accounts or configurable categories.
Income and expense mapping.
Internal transfer elimination.
Manual adjustments.
Period closing.
Review and approval.
Financial statement generation.
Market intelligence engine
Price movement.
Volume change.
Liquidity movement.
Holder concentration.
Market comparisons.
Asset exposure.
Every calculation must be reproducible from stored source records and calculation versions.
8. Database architecture
The database should be designed around workspace ownership, financial provenance and auditability.
8.1 Core entities
users
  id
  email
  display_name
  preferences

workspaces
  id
  name
  type [personal, business]
  base_currency
  created_by

workspace_members
  id
  workspace_id
  user_id
  role
  permissions

organisations
  id
  workspace_id
  legal_name
  business_type
  metadata

wallets
  id
  workspace_id
  network
  address
  label
  purpose
  owner_id
  status

assets
  id
  provider
  provider_asset_id
  network
  contract_address
  symbol
  name
  metadata

wallet_balances
  id
  workspace_id
  wallet_id
  asset_id
  quantity
  price_usd
  value_usd
  observed_at

transactions
  id
  workspace_id
  wallet_id
  network
  transaction_hash
  block_time
  raw_data_reference

financial_events
  id
  workspace_id
  transaction_id
  event_type
  category
  amount
  asset_id
  valuation
  confidence
  review_status

transfers
  id
  workspace_id
  source_event_id
  destination_event_id
  match_status

market_snapshots
  id
  asset_id
  source
  price
  volume
  market_cap
  observed_at

pools
  id
  provider_pool_id
  network
  token_0
  token_1

reports
  id
  workspace_id
  period_start
  period_end
  status
  generated_at

investigations
  id
  workspace_id
  question
  findings
  evidence_manifest
  status

audit_logs
  id
  workspace_id
  actor_id
  action
  target_type
  target_id
  created_at
This is a conceptual schema, not a final migration. Actual table definitions, indexes, foreign keys, constraints and data types must be designed and tested before implementation.
8.2 Additional tables
The full platform will also require:
wallet_tags
wallet_ownership_claims
asset_categories
transaction_counterparties
transaction_classifications
financial_adjustments
accounting_periods
chart_of_accounts
report_snapshots
report_evidence
market_watchlists
market_alerts
alert_events
agent_runs
agent_tool_calls
agent_memory
api_usage
api_cache_metadata
data_source_status
subscription_plans
workspace_entitlements
notifications
file_exports
webhook_subscriptions
8.3 Security and isolation
This is non-negotiable.
Every workspace-owned table must have a workspace relationship.
RLS must prevent cross-workspace access.
Server-side services must independently enforce permissions.
Supabase service-role credentials must never reach the browser.
Wallet addresses must be treated as public identifiers, but linked financial activity remains private workspace data.
AI retrieval must be scoped to the current workspace.
Audit logs must be append-only to ordinary users.
Report exports must use authorised, time-limited access.
Secrets must be stored server-side.
Sensitive operations must require reauthentication where appropriate.
9. AI architecture: Moneta’s financial intelligence agents
AI should be one of Moneta’s defining capabilities, but it must operate on top of reliable financial data.
I recommend a multi-agent architecture with a central orchestrator.
Do not create agents just to make the application sound advanced. Each agent should own a distinct responsibility, have restricted tools and return structured results.
9.1 Personal agents
Personal Finance Agent
Understands wallets, balances, transactions, transfers, financial activity and portfolio performance.
Market Research Agent
Investigates assets, market data, exchanges, categories, pools, liquidity, holders and relevant market conditions.
Portfolio Intelligence Agent
Analyses allocation, concentration, historical performance and asset contribution.
Personal Reporting Agent
Produces financial summaries and reports using verified calculations.
9.2 Business agents
Financial Operations Agent
Coordinates organisational transaction reconstruction, categorisation and financial close.
Treasury Intelligence Agent
Investigates holdings, market exposure, liquidity and asset concentration.
Reconciliation Agent
Matches internal transfers, identifies discrepancies and prepares review items.
Investigation Agent
Answers complex questions by coordinating wallet, transaction and market intelligence.
Reporting Agent
Generates period-based financial reports and records the evidence used.
9.3 Orchestrator workflow
flowchart TD
    A[User question or scheduled task] --> B[Moneta Orchestrator]
    B --> C[Workspace permission check]
    C --> D[Intent and task planning]
    D --> E[Select specialist agent]
    E --> F[Call structured data tools]
    F --> G[Retrieve CoinGecko data]
    F --> H[Retrieve chain evidence]
    G --> I[Deterministic calculations]
    H --> I
    I --> J[Evidence and completeness checks]
    J --> K[Generate findings]
    K --> L[Save investigation and audit trail]
    L --> M[Return answer with evidence]
9.4 AI tool rules
The agents must:
Never invent missing transaction data.
Never claim a transaction is verified without evidence.
Never confuse an internal transfer with income.
Never confuse market depreciation with an actual cash outflow.
Never calculate PnL without a defensible methodology.
Never treat a token’s market price as guaranteed executable value.
Never access a workspace the user cannot access.
Never execute a financial transaction without separate authorisation.
Identify stale and incomplete data.
Explain the calculation behind important financial claims.
Financial evidence format
Every investigation should produce a structured result.
Investigation
  question
  workspace
  period
  generated_at

  findings[]
    claim
    value
    explanation
    confidence
    evidence_refs[]

  calculations[]
    formula
    inputs
    result
    methodology_version

  limitations[]
  unresolved_items[]
  data_sources[]
The AI’s written answer should be generated from this structured result, not be the sole source of truth.
9.5 Agent memory
Moneta can retain useful user preferences and business context, such as:
Preferred reporting currency.
Wallet labels.
Known organisation wallet ownership.
Accounting categories.
Reporting schedules.
Approved classification corrections.
User watchlists.
Organisation-specific terminology.
It must not silently turn a previous guess into verified financial truth.
A correction made by a user should be distinguishable from a chain-verified fact.
10. Real-time intelligence and monitoring
This is where Moneta moves beyond a conventional financial dashboard.
CoinGecko’s API offering includes WebSocket and webhook capabilities. Its current pricing comparison distinguishes access and connection limits by plan. CoinGecko +1
Moneta should use these capabilities to deliver relevant monitoring.
10.1 Personal monitoring
Price thresholds.
Percentage price changes.
New pool discoveries.
Liquidity deterioration.
Trending market conditions.
Wallet transaction notifications.
Large inflows and outflows.
Significant portfolio changes.
10.2 Business monitoring
Treasury valuation changes.
Large outgoing transactions.
Unexpected wallet movements.
Reconciliation exceptions.
Asset concentration changes.
Liquidity deterioration.
Significant market changes affecting treasury holdings.
Scheduled treasury summaries.
10.3 Alert architecture
CoinGecko WebSocket / REST
          |
          v
     Market Event
          |
          v
   Moneta Event Processor
          |
          v
    Alert Rule Engine
          |
          v
    Workspace Evaluation
          |
          v
   Personal / Business Alert
          |
          v
 Email / In-app / Push
The event processor should deduplicate repeated events and avoid flooding users.
A WebSocket subscription should only be created when a real product feature needs the stream. We should not maintain hundreds of expensive streams simply because real-time functionality exists.
11. Product navigation and user experience
Moneta should feel like a premium financial product, not a blockchain developer dashboard.
The design system should be consistent across both experiences, but their navigation and information architecture should reflect their different jobs.
11.1 Personal navigation
MONETA
Personal
Overview
My wallets
Activity
Portfolio
Markets
Research
Ask Moneta
Reports
Alerts
Settings
11.2 Business navigation
MONETA
Business
Overview
Treasury
Wallet directory
Transactions
Reconciliation
Market intelligence
Investigations
AI finance
Reports
Team
Audit log
Organisation settings
11.3 Design direction
I recommend:
Dark charcoal and warm off-white as the primary visual foundation.
A restrained champagne or muted gold accent.
Strong typography.
Carefully structured data tables.
Excellent chart hierarchy.
Subtle motion and responsive transitions.
Minimal decorative gradients.
No generic AI-dashboard aesthetic.
No oversized empty cards.
No unnecessary glassmorphism.
No fake financial data in production screens.
The product should look like a serious financial platform while remaining approachable to a first-time crypto user.
12. Implementation roadmap
The implementation should be staged, with working software at the end of each stage.
The biggest risk is attempting to build every API integration, every AI agent and both full product experiences at once.
I would build a shared foundation, then deliver Personal and Business in controlled increments.
Recommended implementation sequence
Phase 0: Technical discovery and API verification
Objective: Remove uncertainty before building around assumptions.
Deliverables:
Read the current CoinGecko API documentation.
Enumerate all API families and endpoints.
Identify required plan access.
Verify the hackathon API key.
Test supported Solana and other network combinations.
Test wallet balances, trades, transfers and PnL where available.
Test onchain token, pool, holder and security endpoints.
Test RWA, NFT and public treasury endpoints.
Test WebSocket and webhook access.
Save actual response fixtures.
Record rate limits and credit consumption.
Create a verified endpoint compatibility matrix.
Acceptance criteria
Every endpoint is classified as verified, unsupported, inaccessible or not yet tested.
No assumed Solana compatibility.
No fabricated API responses.
The product has a realistic API usage model.
Critical MVP dependencies have working test calls.
The API key should remain on the server and must never appear in source code, frontend bundles or public logs.
Phase 1: Product foundation
Objective: Build the platform on which both products operate.
Deliverables:
Authentication.
Account creation.
Personal and Business account selection.
Workspace creation.
Workspace switching.
Organisation profiles.
Membership and role management.
Database schema.
RLS policies.
Wallet registry.
CoinGecko API client.
Solana integration layer.
Background job infrastructure.
API usage tracking.
Logging and monitoring.
Acceptance criteria
A user can create a Personal workspace.
A user can create a Business workspace.
A user can join multiple workspaces.
Workspace data is isolated.
Wallets can be added and stored.
Background ingestion works independently of the browser.
Phase 2: CoinGecko data platform
Objective: Build the reusable CoinGecko integration layer.
Deliverables:
Coins and token services.
Price and historical data services.
Global market service.
Category service.
Search and discovery.
CEX market service.
Derivatives service.
Onchain token service.
Pool and liquidity service.
OHLCV service.
Trade service.
Wallet data service.
Holder and trader service.
Security service.
RWA service.
NFT service.
Public treasury service.
WebSocket service.
Webhook service.
Every service should have tests, typed response models, error handling and usage accounting.
Acceptance criteria
A single CoinGecko integration layer serves both Personal and Business. The frontend never directly calls CoinGecko using a secret API key.
Phase 3: Financial intelligence foundation
Objective: Convert raw data into trustworthy financial information.
Deliverables:
Asset identity resolution.
Price and currency normalisation.
Historical valuation.
Transaction reconstruction.
Transfer matching.
Event categorisation.
PnL methodology.
Portfolio calculations.
Financial data provenance.
Confidence and uncertainty handling.
Data completeness checks.
Acceptance criteria
Internal transfers are not automatically counted as income or expenses.
Valuations preserve their timestamps and sources.
Duplicate ingestion does not create duplicate financial events.
Unknown events remain visibly unclassified.
Calculation outputs can be reproduced.
Phase 4: Moneta Personal
Objective: Deliver the first complete personal experience.
Build in this order:
Personal onboarding.
Wallet management.
Personal overview.
Wallet balances.
Transaction activity.
Transaction reconstruction.
Portfolio performance.
Market research.
Asset research.
Financial reports.
Alerts.
Ask Moneta.
Acceptance criteria
A new user can add a supported wallet, understand their tracked financial position, inspect financial activity, research relevant assets and ask evidence-backed questions.
Phase 5: Moneta Business
Objective: Deliver the organisational finance experience.
Build in this order:
Organisation onboarding.
Workspace and team management.
Wallet directory.
Treasury dashboard.
Transaction reconstruction.
Internal transfer reconciliation.
Financial review workflow.
Treasury intelligence.
Financial investigations.
Reporting.
Audit trail.
Scheduled financial close.
Acceptance criteria
A company can register, connect its organisational wallets, label them, review transactions, reconcile supported internal transfers and generate a report with evidence and unresolved exceptions.
Phase 6: AI and automation
Objective: Make the product intelligent and proactive.
Deliverables:
Tool registry.
Personal finance agent.
Personal research agent.
Business finance agent.
Treasury intelligence agent.
Reconciliation agent.
Investigation orchestrator.
Report-generation agent.
Scheduled jobs.
Evidence manifests.
Agent usage tracking.
Human review and correction.
Acceptance criteria
AI responses must use structured tools, respect workspace permissions and return verifiable evidence for important financial conclusions.
Phase 7: Real-time and advanced capabilities
Objective: Expand the platform’s monitoring and market intelligence.
Deliverables:
WebSocket integrations.
Webhook processing.
Market monitoring.
Wallet activity alerts.
Liquidity alerts.
Holder trend alerts.
Treasury monitoring.
RWA and NFT experiences.
Public treasury benchmarking.
Advanced exchange and derivatives analytics.
Additional networks where verified.
Acceptance criteria
Alerts are deduplicated, relevant and permission-aware. Advanced capabilities degrade gracefully when an endpoint is unavailable.
Phase 8: Production hardening and launch
Objective: Make Moneta dependable enough for real users and organisations.
Deliverables:
Security review.
Database isolation tests.
API load tests.
Background job recovery tests.
Financial calculation tests.
AI hallucination and permission tests.
Data quality monitoring.
Usage and cost dashboards.
Error reporting.
Backups and recovery.
Terms, privacy and disclaimers.
Subscription enforcement.
Production deployment.
Documentation.
13. Testing and financial correctness
Moneta deals with financial information. A beautiful interface is meaningless if the numbers are wrong.
I would make financial correctness one of the strongest engineering priorities.
13.1 Required test categories
Test
What it proves
Wallet ingestion
Correctly retrieves and stores supported wallet data
Transaction reconstruction
Identifies financial events accurately
Internal transfer matching
Does not double-count internal movements
Historical valuation
Uses the correct historical price and timestamp
PnL calculations
Produces reproducible performance figures
Portfolio calculations
Correctly consolidates supported holdings
API compatibility
Handles unsupported networks and endpoints
Workspace isolation
Prevents cross-account access
AI evidence
Answers are supported by retrieved records
Reporting
Generated reports reconcile with underlying calculations
Real-time monitoring
Alerts are deduplicated and correctly delivered
Billing
Enforces entitlements and usage limits

13.2 Required financial test scenarios
Create deterministic fixtures for at least these scenarios:
A wallet receives USDC.
A wallet sends USDC.
A user swaps SOL for USDC.
A user transfers SOL between two owned wallets.
A user receives a token with no reliable historical price.
A wallet interacts with a DeFi protocol.
A company moves funds between three internal wallets.
A company pays a contractor.
A company receives revenue.
A company swaps one treasury asset for another.
A company experiences market depreciation without any outflow.
A transaction is missing from one data source.
Two data sources report conflicting details.
A wallet contains spam tokens or dust balances.
A user corrects a transaction classification.
For each scenario, specify the expected financial interpretation and expected calculation.
Example: internal transfer
A company has two wallets:
Treasury: 10,000 USDC.
Operations: 0 USDC.
It transfers 2,000 USDC from Treasury to Operations.
The correct organisational position remains 10,000 USDC before fees.
The wallet-level balances change, but the company has not earned or spent 2,000 USDC.
This should be an automated regression test.
13.3 Financial methodology requirements
Moneta must explicitly define:
Cost-basis methodology.
Realised PnL methodology.
Unrealised PnL methodology.
Treatment of internal transfers.
Treatment of fees.
Treatment of rewards.
Treatment of airdrops.
Treatment of liquidity positions.
Treatment of NFTs.
Historical valuation methodology.
Currency conversion methodology.
Missing-price treatment.
Reporting-period boundaries.
Do not call a portfolio’s change in market value “profit” without considering deposits, withdrawals and other capital flows.
Likewise, a wallet’s provider-reported PnL and Moneta’s reconstructed period-based performance should be shown as different measures when their methodologies differ.
14. Subscription and monetisation strategy
Moneta should be designed as a subscription business from the beginning.
I would have two product lines with separate entitlements.
Personal subscriptions
Feature
Free
Premium
Wallet tracking
Limited
Expanded
Portfolio overview
Yes
Advanced
Transaction history
Limited
Extended
Historical analysis
Basic
Advanced
Market research
Limited
Expanded
AI investigations
Limited usage
Higher usage
Alerts
Basic
Advanced
Financial reports
Basic
Extended exports
Advanced asset research
Limited
Expanded

Business subscriptions
Feature
Starter
Growth
Enterprise
Organisation workspace
Yes
Yes
Yes
Wallet directory
Limited
Expanded
Custom
Financial reconstruction
Yes
Yes
Yes
Reconciliation
Basic
Advanced
Advanced
Team members
Limited
Expanded
Custom
Treasury analytics
Basic
Advanced
Advanced
AI investigations
Limited
Expanded
Custom
Reporting
Standard
Advanced
Custom
Audit trail
Yes
Yes
Yes
Integrations
Standard
Expanded
Custom
Support
Standard
Priority
Dedicated

Exact wallet limits, AI quotas and pricing should be established through API cost modelling and customer validation.
A particularly important monetisation decision
Do not make every API request a separately billed user action.
Users should subscribe to an outcome:
Understanding their finances.
Monitoring their portfolio.
Investigating financial activity.
Managing company treasury.
Automating financial close.
Moneta should optimise API calls behind the scenes using caching, batch requests, incremental updates and shared market-data retrieval.
CoinGecko’s usage accounting and published overage policy make this important for protecting gross margins. Coingecko Knowledge Base +2
15. Product differentiation
Moneta will compete with several existing categories:
Category
What existing products commonly solve
Moneta’s intended difference
Wallet trackers
Show balances and activity
Reconstruct financial meaning
Portfolio trackers
Track asset values and performance
Explain performance using wallet and market evidence
Block explorers
Show raw blockchain activity
Translate activity into financial events
DEX analytics
Show pools, trades and liquidity
Connect market intelligence to personal and organisational finances
Crypto accounting
Record and reconcile financial activity
Combine accounting with market intelligence and AI investigations
Treasury dashboards
Show organisational holdings
Explain treasury movements, market exposure and financial changes

This differentiation is a product hypothesis, not a claim that no competitor offers overlapping functionality. Competitor research and customer interviews should validate the actual gaps before launch.
The feature that should define Moneta
I would centre the product around a capability called:
Financial Intelligence
Ask anything about your money. Get an answer backed by evidence.
Personal example
“Why did my portfolio decline this month?”
Business example
“Investigate every unexplained treasury movement this quarter.”
The system reconstructs relevant financial activity, retrieves market information, performs calculations, investigates the underlying evidence and produces a reviewable explanation.
That is the capability that should connect all the product modules.
16. Risks and how to handle them
Risk
Required mitigation
Incomplete wallet history
Clearly show coverage periods and missing records
Unsupported networks
Validate support before wallet onboarding
Incorrect transaction classification
Confidence scores and user review
Incorrect internal transfer matching
Multi-signal matching and manual confirmation
Historical pricing gaps
Explicit missing valuation states
Incorrect PnL
Defined methodology and regression tests
API rate limits
Caching, scheduling and usage budgets
API provider outage
Retry, stale-data indicators and graceful degradation
AI hallucinations
Tool-based answers and evidence validation
Workspace data leakage
RLS and server-side authorisation
Inaccurate liquidity assumptions
Show market liquidity separately from executable liquidation value
Incomplete DeFi position accounting
Add protocol-specific integrations
Subscription cost overruns
Per-workspace usage budgets and alerts

Particularly important: historical wallet data
CoinGecko’s wallet documentation describes current balances, trades, transfers and PnL, but these are not equivalent to a complete historical balance ledger. Its wallet transfer documentation also describes query-window limitations. Moneta must reconstruct historical positions carefully, preserve ingestion coverage and backfill where possible. Coingecko +1
Particularly important: DeFi positions
A wallet balance does not necessarily represent everything a user owns in DeFi.
Liquidity positions, lending deposits, staking positions and protocol-specific claims may require dedicated protocol integrations and onchain account decoding.
Moneta should not claim complete net worth until it has adequate coverage for the relevant asset types.
17. Launch strategy
I would launch Moneta with a clear progression.
Stage 1: Personal beta
Recruit users who actively use digital asset wallets.
Focus on:
Wallet connection.
Financial activity.
Portfolio overview.
Historical analysis.
Ask Moneta.
Measure whether users understand their finances better and return to the application.
Stage 2: Business pilot
Recruit a small number of Web3 organisations.
Focus on:
Multi-wallet management.
Treasury valuation.
Internal transfer reconciliation.
Financial investigations.
Monthly reports.
The initial goal is not to sell an enormous accounting platform. It is to prove that Moneta can remove real manual financial work.
Stage 3: Broader market intelligence
Expand the full CoinGecko-driven research environment:
CEXs.
Derivatives.
DEX pools.
Token discovery.
Holders and traders.
RWAs.
NFTs.
Public treasuries.
Real-time monitoring.
Stage 4: Advanced financial operations
Expand into:
More networks.
More DeFi protocols.
Accounting integrations.
Treasury workflows.
Advanced permissions.
Automated financial close.
Enterprise integrations.
18. Success metrics
Moneta needs product metrics that measure actual value, not just the number of API requests.
Area
Metric
Activation
Percentage of users who add a wallet and see a useful financial overview
Engagement
Weekly active users
Retention
30-day retained users
Personal value
Completed financial investigations per user
Business value
Reconciled transactions per organisation
Business efficiency
Time saved during financial close
Data quality
Percentage of records with reliable source and valuation
Reliability
Successful ingestion and job completion
AI quality
Evidence-supported answer rate
Trust
User corrections and unresolved classifications
Monetisation
Free-to-paid conversion and recurring revenue
Infrastructure
API credits per active workspace
Gross margin
Revenue less attributable data and infrastructure costs

The most important early business metric should be the number of financial tasks Moneta completes accurately that would otherwise have required manual work.
19. The Codex execution brief
This is how I want the actual build to be approached.
Do not give Codex a vague instruction to “build Moneta”. It needs to behave as a senior engineering agent responsible for planning, implementation, testing, validation and delivery.
Implementation mandate
Recommended
Codex must:
Inspect the existing repository before changing anything.
Identify existing infrastructure and reusable code.
Read current official CoinGecko documentation.
Verify the available API key and endpoint entitlements.
Create the exhaustive capability matrix.
Design the complete data model and workspace permissions.
Implement the shared platform before duplicating product experiences.
Build Personal and Business as distinct workspace experiences.
Integrate and test the CoinGecko data families.
Implement deterministic financial calculations.
Implement the AI agent system with controlled tools.
Build complete responsive interfaces.
Write integration, unit, security and financial correctness tests.
Run real API integrations where credentials are available.
Test unsupported endpoints and graceful fallbacks.
Produce documentation and deployment instructions.
19.1 Mandatory development behaviour
Codex should work as an autonomous implementation agent.
It must not stop after creating a project plan or mockup.
It should:
Inspect files and understand the current project.
Make implementation decisions.
Build the application.
Run migrations.
Start services.
Run tests.
Diagnose and fix failures.
Verify the interfaces in a browser.
Test real API responses.
Validate workspace isolation.
Check financial calculations.
Keep documentation updated.
It must not invent completed functionality, use fake financial data in production, hide failing tests or claim an API integration works without evidence.
19.2 Required project documentation
The repository should contain:
docs/
  PRODUCT_VISION.md
  PRODUCT_REQUIREMENTS.md
  PERSONAL_EXPERIENCE.md
  BUSINESS_EXPERIENCE.md

  ARCHITECTURE.md
  DATABASE_SCHEMA.md
  SECURITY_MODEL.md
  WORKSPACE_PERMISSIONS.md

  COINGECKO_CAPABILITY_MATRIX.md
  COINGECKO_INTEGRATION.md
  SOLANA_INTEGRATION.md
  API_USAGE_BUDGET.md

  FINANCIAL_METHODOLOGY.md
  TRANSACTION_CLASSIFICATION.md
  RECONCILIATION_RULES.md
  VALUATION_METHODOLOGY.md

  AI_AGENT_ARCHITECTURE.md
  AI_TOOL_REGISTRY.md
  EVIDENCE_AND_PROVENANCE.md

  TESTING_STRATEGY.md
  DEPLOYMENT.md
  OPERATIONS.md
  KNOWN_LIMITATIONS.md
The documentation must describe the implementation as it actually exists, not merely the intended design.
20. Final product definition
MONETA
Onchain Financial Intelligence
One platform. Two financial experiences. One intelligence engine.
Moneta Personal
Understand your financial life. Track wallets, understand transactions, analyse your portfolio, research markets and investigate your financial activity.
Moneta Business
Understand your organisation’s finances. Manage treasury wallets, reconcile activity, investigate movements, monitor exposure and generate financial reports.
Powered by financial intelligence
CoinGecko data, blockchain evidence, deterministic financial calculations and AI-powered investigations work together to turn raw digital asset activity into useful financial understanding.
The non-negotiable principles
Personal and Business must both be first-class products.
Both must use the full relevant CoinGecko API capability surface.
CoinGecko integration must be centralised and reusable.
Financial calculations must be deterministic and testable.
AI must work with real data and verifiable evidence.
Personal and organisational data must remain isolated.
Unknown information must be labelled unknown, not guessed.
The product must be genuinely useful before advanced automation is introduced.
API usage must be monitored and optimised.
The interface must feel like a serious, polished financial product.
What I would prioritise immediately
Before Codex starts building the full platform, I would settle three foundational deliverables:
The CoinGecko API verification matrix: Every capability, exact endpoint, plan access, network coverage, response fields, product use and test status.
The complete database and financial methodology: Especially transaction reconstruction, historical valuation, PnL, internal transfer matching and workspace isolation.
The interface specification: The actual Personal and Business screens, navigation, workflows and design system.
These three prevent the most expensive mistakes: building around unsupported API assumptions, calculating financial information incorrectly, or designing an application that cannot support both account types cleanly.
My recommendation is to make Moneta a serious, production-minded financial platform from its foundations, while releasing it incrementally. The ambition should be broad, but every feature that reaches a user should be real, reliable and useful.


