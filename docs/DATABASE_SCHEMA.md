# Database schema

## Platform foundation migration

`supabase/migrations/20261209120000_platform_foundation.sql` establishes the initial workspace boundary:

- `profiles`: private user preferences and display name, keyed to `auth.users`; `/account` provides self-service display-name editing.
- `workspaces`: Personal or Business workspace and reporting currency.
- `workspace_members`: one owner and role-bearing memberships.
- `organizations`: Business workspace legal and business metadata; owners and admins can edit these fields in workspace settings.
- `wallets`: read-only address registry, scoped by workspace, network and address.
- `audit_logs`: append-only wallet change history.

`create_workspace` creates the workspace, its owner membership and (for Business) its organisation record atomically. Direct inserts into workspaces and memberships are not granted to client roles.

Wallet registry records do not imply that balances, transaction history or ownership have been verified. Ingestion, normalized assets, balances, financial events, transfers, prices and reports are later migrations.

## Invariants

- Every workspace-owned record carries a non-null `workspace_id`.
- The same address can be registered in distinct workspaces; it is unique only within one workspace and network.
- Workspace membership is required by RLS before reading workspace records.
- `base_currency` is a three-letter uppercase code.
- Wallets are archived through status rather than deleted by ordinary authenticated clients.
- Normal users cannot modify or delete audit rows.

## Applying and testing

Apply migrations with the Supabase CLI or the Supabase SQL editor. The pgTAP test in `supabase/tests/workspace_isolation.test.sql` exercises profile creation, wallet archival/auditing, workspace ownership and cross-workspace read/write isolation. Run it against a configured local Supabase stack with `supabase test db`.

The migration has not yet been applied to a Supabase project in this workspace; there are no Supabase URL or publishable-key values configured here.
