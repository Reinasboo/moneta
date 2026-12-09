-- Durable imports, immutable source snapshots, reviewable financial events.
alter table public.wallets add constraint wallets_workspace_id_unique unique(workspace_id,id);
create table public.ingestion_jobs (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 wallet_id uuid not null, status text not null default 'queued' check(status in ('queued','running','complete','failed')),
 attempts integer not null default 0, available_at timestamptz not null default now(), locked_at timestamptz,
 error text, created_at timestamptz not null default now(), completed_at timestamptz,
 unique(id,workspace_id), foreign key(workspace_id,wallet_id) references public.wallets(workspace_id,id) on delete cascade
);
create unique index ingestion_one_pending_wallet on public.ingestion_jobs(wallet_id) where status in ('queued','running');
create index ingestion_due on public.ingestion_jobs(available_at) where status = 'queued';
create table public.wallet_snapshots (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 wallet_id uuid not null, import_id uuid not null references public.ingestion_jobs(id), observed_at timestamptz not null,
 balances jsonb not null, provider_pnl jsonb, coverage jsonb not null default '{}'::jsonb,
 foreign key(workspace_id,wallet_id) references public.wallets(workspace_id,id) on delete cascade,
 unique(import_id), unique(id,workspace_id)
);
create index wallet_snapshots_latest on public.wallet_snapshots(workspace_id,wallet_id,observed_at desc);
create table public.financial_events (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 wallet_id uuid not null, source_id text not null, transaction_hash text not null, network text not null,
 occurred_at timestamptz not null, event_type text not null, classification text not null default 'unclassified',
 direction text check(direction in ('in','out','swap')), asset_address text, quantity numeric, value_usd numeric,
 confidence numeric not null default 0, raw_data jsonb not null, evidence jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 foreign key(workspace_id,wallet_id) references public.wallets(workspace_id,id) on delete cascade,
 unique(workspace_id,wallet_id,event_type,source_id), unique(id,workspace_id)
);
create index financial_events_period on public.financial_events(workspace_id,occurred_at desc);
create table public.classification_reviews (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 event_id uuid not null, classification text not null check(classification in ('income','expense','internal_transfer','trade','fee','reward','airdrop','liquidity','nft','unclassified')),
 reason text not null check(length(btrim(reason)) between 1 and 2000), reviewed_by uuid not null references public.profiles(id),
 created_at timestamptz not null default now(), foreign key(event_id,workspace_id) references public.financial_events(id,workspace_id) on delete cascade
);
alter table public.ingestion_jobs enable row level security;
alter table public.wallet_snapshots enable row level security;
alter table public.financial_events enable row level security;
alter table public.classification_reviews enable row level security;
grant all on public.ingestion_jobs,public.wallet_snapshots,public.financial_events,public.classification_reviews to service_role;
grant select on public.ingestion_jobs,public.wallet_snapshots,public.financial_events,public.classification_reviews to authenticated;
create policy ingestion_read on public.ingestion_jobs for select to authenticated using(public.is_workspace_member(workspace_id));
create policy snapshots_read on public.wallet_snapshots for select to authenticated using(public.is_workspace_member(workspace_id));
create policy events_read on public.financial_events for select to authenticated using(public.is_workspace_member(workspace_id));
create policy reviews_read on public.classification_reviews for select to authenticated using(public.is_workspace_member(workspace_id));

create function public.enqueue_wallet_import(p_wallet_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare w public.wallets; result uuid;
begin
 select * into w from public.wallets where id=p_wallet_id and status='active';
 if not found or not public.has_workspace_role(w.workspace_id,array['owner','admin','finance_manager','analyst']::public.workspace_role[]) then raise exception 'Wallet import is not permitted' using errcode='42501'; end if;
 insert into public.ingestion_jobs(workspace_id,wallet_id) values(w.workspace_id,w.id)
 on conflict(wallet_id) where status in ('queued','running') do update set available_at=public.ingestion_jobs.available_at returning id into result;
 return result;
end $$;
revoke all on function public.enqueue_wallet_import(uuid) from public,anon;
grant execute on function public.enqueue_wallet_import(uuid) to authenticated;

create function public.wallet_initial_import() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.ingestion_jobs(workspace_id,wallet_id) values(new.workspace_id,new.id) on conflict do nothing;
 return new;
end $$;
revoke all on function public.wallet_initial_import() from public,anon,authenticated;
create trigger wallet_initial_import after insert on public.wallets for each row execute function public.wallet_initial_import();

create function public.claim_wallet_import() returns setof public.ingestion_jobs language plpgsql security definer set search_path='' as $$
begin
 update public.ingestion_jobs set status='queued',locked_at=null where status='running' and locked_at < now()-interval '10 minutes';
 update public.ingestion_jobs set status='failed' where status='queued' and attempts >= 5;
 return query with next_job as (
 select id from public.ingestion_jobs where status='queued' and available_at <= now() and attempts < 5 order by available_at for update skip locked limit 1
 ) update public.ingestion_jobs j set status='running',attempts=attempts+1,locked_at=now() from next_job n where j.id=n.id returning j.*;
end $$;
revoke all on function public.claim_wallet_import() from public,anon,authenticated;
grant execute on function public.claim_wallet_import() to service_role;

create function public.review_financial_event(p_event_id uuid,p_classification text,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare event public.financial_events;
begin
 select * into event from public.financial_events where id=p_event_id for update;
 if not found or not public.has_workspace_role(event.workspace_id,array['owner','admin','finance_manager','reviewer']::public.workspace_role[]) then raise exception 'Review is not permitted' using errcode='42501'; end if;
 insert into public.classification_reviews(workspace_id,event_id,classification,reason,reviewed_by) values(event.workspace_id,event.id,p_classification,p_reason,auth.uid());
 update public.financial_events set classification=p_classification where id=event.id;
 insert into public.audit_logs(workspace_id,actor_id,action,target_type,target_id,change_data) values(event.workspace_id,auth.uid(),'financial_event.reviewed','financial_event',event.id::text,jsonb_build_object('before',event.classification,'after',p_classification,'reason',p_reason));
end $$;
revoke all on function public.review_financial_event(uuid,text,text) from public,anon;
grant execute on function public.review_financial_event(uuid,text,text) to authenticated;

insert into public.ingestion_jobs(workspace_id,wallet_id) select workspace_id,id from public.wallets where status='active' on conflict do nothing;
revoke insert,update on public.report_snapshots from authenticated;
