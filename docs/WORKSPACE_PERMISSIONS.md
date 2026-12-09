# Workspace permissions

| Role | Read workspace data | Edit settings | Add/update wallets | Read audit log |
| --- | --- | --- | --- | --- |
| owner | Yes | Yes | Yes | Yes |
| admin | Yes | Yes | Yes | Yes |
| finance_manager | Yes | No | Yes | No |
| analyst | Yes | No | No | No |
| reviewer | Yes | No | No | Yes |
| reader | Yes | No | No | No |

These are the initial roles stored by the foundation migration. RLS permits members to read their workspace and permits `owner`, `admin` and `finance_manager` to add or update wallet records. Only `owner` and `admin` can update workspace and organisation settings through the workspace detail screen. Audit reads are restricted to `owner`, `admin` and `reviewer`.

Workspace creation is implemented as a database RPC that creates the owner membership atomically. Invitations, role changes, member removal, owner transfer and per-action overrides are not implemented yet and must not be simulated by direct client writes.
