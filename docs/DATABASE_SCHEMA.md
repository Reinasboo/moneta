# Database schema

Supabase Postgres is the system of persistence for Moneta's user, workspace,
wallet, and review records. `supabase/migrations` is the authoritative schema
history; this summary is an index, not a substitute for reading migration SQL
or checking the deployed project.

## Migration domains

| Migration | Domain |
| --- | --- |
| `20261209120000_platform_foundation.sql` | Profiles, workspaces, members, organizations, wallets, audit logs, workspace creation |
| `20261209130000_privy_auth_bridge.sql` | Privy subject-to-internal-UUID mapping and provisioning |
| `20261209140000_intelligence_workflows.sql` | Watchlists, alerts/events, investigations, report snapshots, usage records, invitations |
| `20261209150000_ai_workspace.sql` | AI preferences and workspace memories |
| `20261209160000_ai_conversations.sql` | Conversations and messages |
| `20261209170000_telegram_bridge.sql` | Telegram link tokens and connections |
| `20261209180000_wallet_ingestion.sql` | Ingestion jobs, wallet snapshots, financial events, classification reviews |
| `20261209190000_market_delivery.sql` | Market updates, live-stream leases, scheduled wallet refresh support |
| `20261209200000_latest_snapshot_view.sql` | Latest wallet snapshots with caller-preserving RLS |
| `20261209210000_team_access.sql` | Atomic invitation acceptance and protected role changes |

On 9 December 2026, all ten migrations through `20261209210000_team_access.sql` were applied to the linked production project. Rollback-only SQL checks verified provisioning, import deduplication, classification review history and cross-workspace access denial. Recheck remote history for each subsequent release.

## Data invariants

- Workspace-owned records carry `workspace_id`; RLS policies and membership
  checks enforce workspace isolation.
- Wallets are public-address registry records. Registration is not proof of
  ownership or complete wallet history.
- Provider snapshots retain observation time, provider PnL (when available),
  and coverage metadata.
- Imported events retain source identifiers and evidence. Classification
  reviews are separate human decisions.
- Reporting currency is an uppercase three-letter `base_currency` on the
  workspace. Provider wallet values remain in their source denomination.
- Ordinary authenticated clients cannot use the service-role key or bypass
  RLS.
- Audit and financial records have stricter write paths than ordinary
  workspace reads; inspect the migration's policies before adding a new write.

## Security review checklist for schema changes

1. Add `workspace_id` to every workspace-owned record and constrain foreign
   keys to the correct workspace where practical.
2. Enable RLS and write explicit policies for each operation.
3. Keep `SECURITY DEFINER` functions narrowly scoped with a fixed/empty search
   path and explicit grants.
4. Ensure clients cannot set actor, membership, review, or audit fields they
   are not authorized to control.
5. Add cross-workspace read/write and role-specific tests.
6. Document data retention, provenance, migration order, and rollback risks.

## Applying and testing

For local development, use `supabase start`, `supabase db reset`, and
`supabase test db`. Before a hosted migration, inspect local and remote
migration history, review SQL/RLS, back up data, and obtain release approval.
`supabase db push` is a database write, not a harmless verification step.

See [Workspace permissions](./WORKSPACE_PERMISSIONS.md),
[Security model](./SECURITY_MODEL.md), and
[Operations](./OPERATIONS.md).
