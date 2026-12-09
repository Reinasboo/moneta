-- Workspace-owned intelligence records. JSON payloads preserve provider evidence
-- while the surrounding columns keep filtering, permissions and lifecycle typed.
create table public.market_watchlists (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  asset_id text not null check (length(btrim(asset_id)) between 1 and 200), label text,
  created_by uuid not null references public.profiles(id) on delete restrict, created_at timestamptz not null default now(),
  unique (workspace_id, asset_id)
);
create table public.market_alerts (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  kind text not null check (kind in ('price','percentage','volume','liquidity','wallet_flow','large_transaction','market')),
  target text not null, threshold numeric, direction text check (direction in ('above','below','up','down','any')),
  is_active boolean not null default true, config jsonb not null default '{}'::jsonb check (jsonb_typeof(config)='object'),
  created_by uuid not null references public.profiles(id) on delete restrict, created_at timestamptz not null default now()
);
create table public.alert_events (
  id uuid primary key default gen_random_uuid(), alert_id uuid not null references public.market_alerts(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade, dedupe_key text not null,
  payload jsonb not null default '{}'::jsonb, delivered_at timestamptz, created_at timestamptz not null default now(),
  unique (alert_id, dedupe_key)
);
create table public.investigations (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  question text not null check (length(btrim(question)) between 1 and 2000), period_start timestamptz, period_end timestamptz,
  status text not null default 'complete' check (status in ('queued','running','complete','needs_review','failed')),
  findings jsonb not null default '[]'::jsonb, evidence_manifest jsonb not null default '{}'::jsonb,
  calculations jsonb not null default '[]'::jsonb, limitations jsonb not null default '[]'::jsonb,
  created_by uuid not null references public.profiles(id) on delete restrict, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.report_snapshots (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  report_type text not null, period_start timestamptz, period_end timestamptz, status text not null default 'complete',
  methodology_version text not null, source_snapshot jsonb not null default '{}'::jsonb, generated_by uuid not null references public.profiles(id) on delete restrict,
  generated_at timestamptz not null default now()
);
create table public.api_usage (
  id uuid primary key default gen_random_uuid(), workspace_id uuid references public.workspaces(id) on delete set null,
  provider text not null, capability text not null, request_count integer not null default 1 check (request_count > 0),
  credits integer, observed_at timestamptz not null default now(), metadata jsonb not null default '{}'::jsonb
);
create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null check (length(btrim(email)) between 3 and 320), role public.workspace_role not null default 'reader',
  token_hash text not null unique, invited_by uuid not null references public.profiles(id) on delete restrict,
  expires_at timestamptz not null, accepted_at timestamptz, accepted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index workspace_invitations_workspace_idx on public.workspace_invitations(workspace_id, created_at desc);
create index market_alerts_workspace_idx on public.market_alerts(workspace_id, is_active);
create index investigations_workspace_idx on public.investigations(workspace_id, created_at desc);
create index report_snapshots_workspace_idx on public.report_snapshots(workspace_id, generated_at desc);
create index api_usage_provider_time_idx on public.api_usage(provider, observed_at desc);
create trigger investigations_touch_updated_at before update on public.investigations for each row execute function public.touch_updated_at();

alter table public.market_watchlists enable row level security;
alter table public.market_alerts enable row level security;
alter table public.alert_events enable row level security;
alter table public.investigations enable row level security;
alter table public.report_snapshots enable row level security;
alter table public.api_usage enable row level security;
alter table public.workspace_invitations enable row level security;
revoke all on public.market_watchlists, public.market_alerts, public.alert_events, public.investigations, public.report_snapshots, public.api_usage from anon, authenticated;
revoke all on public.workspace_invitations from anon, authenticated;
grant select, insert, update, delete on public.market_watchlists, public.market_alerts to authenticated;
grant select on public.alert_events, public.investigations, public.report_snapshots, public.api_usage to authenticated;
grant insert, update on public.investigations, public.report_snapshots to authenticated;
grant insert on public.api_usage to authenticated;
grant select, insert, update on public.workspace_invitations to authenticated;

create policy market_watchlists_member on public.market_watchlists for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create policy market_alerts_member on public.market_alerts for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create policy alert_events_member on public.alert_events for select to authenticated using (public.is_workspace_member(workspace_id));
create policy investigations_member on public.investigations for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create policy report_snapshots_member on public.report_snapshots for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id) and generated_by = auth.uid());
create policy api_usage_member on public.api_usage for select to authenticated using (workspace_id is null or public.is_workspace_member(workspace_id));
create policy api_usage_insert_member on public.api_usage for insert to authenticated with check (workspace_id is null or public.is_workspace_member(workspace_id));
create policy workspace_invitations_admin on public.workspace_invitations for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]) and invited_by = auth.uid());

-- Team management is deliberately role-scoped: members can read the roster,
-- while owners/admins can change roles. Invitations remain a separate, explicit
-- workflow so an email address is never treated as a verified user identity.
grant update (role) on public.workspace_members to authenticated;
create policy workspace_members_update_admin on public.workspace_members for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));
