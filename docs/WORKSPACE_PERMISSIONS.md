# Workspace permissions

Workspace isolation is enforced by Supabase RLS and server authorization.
Navigation visibility is not an authorization boundary. Verify the migration
history before assuming these policies are active in a deployment.

## Role intent

| Role | Workspace read | Settings | Wallet management | Review/audit intent |
| --- | --- | --- | --- | --- |
| `owner` | Yes | Yes | Yes | Full workspace administration |
| `admin` | Yes | Yes | Yes | Workspace administration |
| `finance_manager` | Yes | No | Yes | Finance workflow permissions |
| `analyst` | Yes | No | No | Read and investigate |
| `reviewer` | Yes | No | No | Review/audit access where policy permits |
| `reader` | Yes | No | No | Read-only |

The exact allowed operation is determined by the applicable migration policy
or RPC, not by this summary. For example, workspace settings are owner/admin
controlled, wallet writes require an allowed wallet-management role, and
financial-event review is gated by `review_financial_event`.

## Membership and invitations

Workspace creation atomically creates the workspace and owner membership.
Owners/admins can create one-time invitation tokens; Moneta stores only the
token hash and expires invitations after seven days. The raw token is returned
once and must be delivered through an approved out-of-band channel; this
endpoint does not send email. Acceptance checks the token, expiry, and
single-use state before adding the authenticated user.

The UI supports member/invitation listing and invitation creation. Direct
role-change, member-removal, and owner-transfer workflows are not exposed in
the current UI. Do not emulate them with arbitrary client-side writes.

## Security test expectations

For each new workspace-owned table, API, or RPC, test:

- member reads versus non-member reads;
- writes by each relevant role;
- cross-workspace IDs and records;
- attempts to spoof actor/role/workspace fields;
- expired, reused, and invalid invitations;
- audit/review provenance and permission boundaries.

See [Security model](./SECURITY_MODEL.md) and
[Database schema](./DATABASE_SCHEMA.md).
