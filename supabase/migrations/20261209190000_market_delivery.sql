create table public.market_updates (
 event_id text primary key, event_type text not null, payload jsonb not null, received_at timestamptz not null default now()
);
alter table public.market_updates enable row level security;
grant select on public.market_updates to authenticated;
grant all on public.market_updates to service_role;
create policy market_updates_authenticated on public.market_updates for select to authenticated using(true);
create table public.market_stream_leases (
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references public.profiles(id) on delete cascade,
 expires_at timestamptz not null
);
alter table public.market_stream_leases enable row level security;
revoke all on public.market_stream_leases from anon,authenticated;
grant all on public.market_stream_leases to service_role;
create function public.acquire_market_stream() returns uuid language plpgsql security definer set search_path='' as $$
declare lease uuid;
begin
 if auth.uid() is null then return null; end if;
 perform pg_advisory_xact_lock(99217361);
 delete from public.market_stream_leases where expires_at < now();
 if exists(select 1 from public.market_stream_leases where user_id=auth.uid()) or (select count(*) from public.market_stream_leases)>=3 then return null; end if;
 insert into public.market_stream_leases(user_id,expires_at) values(auth.uid(),now()+interval '60 seconds') returning id into lease;
 return lease;
end $$;
revoke all on function public.acquire_market_stream() from public,anon;
grant execute on function public.acquire_market_stream() to authenticated;

create function public.schedule_wallet_refreshes() returns void language sql security definer set search_path='' as $$
 insert into public.ingestion_jobs(workspace_id,wallet_id)
 select w.workspace_id,w.id from public.wallets w where w.status='active' and not exists(select 1 from public.wallet_snapshots s where s.wallet_id=w.id and s.observed_at > now()-interval '1 day')
 on conflict do nothing;
$$;
revoke all on function public.schedule_wallet_refreshes() from public,anon,authenticated;
grant execute on function public.schedule_wallet_refreshes() to service_role;
