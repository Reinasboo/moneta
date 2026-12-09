create view public.latest_wallet_snapshots with (security_invoker=true) as
select distinct on (wallet_id) id,workspace_id,wallet_id,import_id,observed_at,balances,provider_pnl,coverage
from public.wallet_snapshots order by wallet_id,observed_at desc,id desc;
grant select on public.latest_wallet_snapshots to authenticated,service_role;
