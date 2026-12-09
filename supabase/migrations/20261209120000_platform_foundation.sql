create type public.workspace_type as enum ('personal', 'business');
create type public.workspace_role as enum (
  'owner',
  'admin',
  'finance_manager',
  'analyst',
  'reviewer',
  'reader'
);
create type public.wallet_status as enum ('active', 'archived');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default ''
    check (length(display_name) <= 120),
  preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 120)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger auth_users_create_profile
after insert on auth.users
for each row execute function public.handle_new_user();

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  type public.workspace_type not null,
  base_currency text not null default 'USD'
    check (base_currency ~ '^[A-Z]{3}$'),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.workspace_role not null,
  invited_by uuid references auth.users (id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create unique index workspace_members_single_owner_idx
  on public.workspace_members (workspace_id)
  where role = 'owner';

create table public.organizations (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  legal_name text not null check (length(btrim(legal_name)) between 1 and 200),
  business_type text,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  network text not null check (network ~ '^[a-z0-9][a-z0-9_-]*$'),
  address text not null check (length(btrim(address)) between 1 and 256),
  label text not null check (length(btrim(label)) between 1 and 120),
  purpose text,
  owner_id uuid references auth.users (id) on delete set null,
  notes text,
  status public.wallet_status not null default 'active',
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, network, address)
);

create index wallets_workspace_status_idx
  on public.wallets (workspace_id, status);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (length(action) between 1 and 120),
  target_type text not null check (length(target_type) between 1 and 80),
  target_id text not null,
  change_data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(change_data) = 'object'),
  created_at timestamptz not null default now()
);

create index audit_logs_workspace_created_idx
  on public.audit_logs (workspace_id, created_at desc);

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create trigger workspaces_touch_updated_at
before update on public.workspaces
for each row execute function public.touch_updated_at();

create trigger organizations_touch_updated_at
before update on public.organizations
for each row execute function public.touch_updated_at();

create trigger wallets_touch_updated_at
before update on public.wallets
for each row execute function public.touch_updated_at();

create function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members as member
    where member.workspace_id = p_workspace_id
      and member.user_id = (select auth.uid())
  );
$$;

create function public.has_workspace_role(
  p_workspace_id uuid,
  p_roles public.workspace_role[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members as member
    where member.workspace_id = p_workspace_id
      and member.user_id = (select auth.uid())
      and member.role = any (p_roles)
  );
$$;

revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.has_workspace_role(uuid, public.workspace_role[]) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.has_workspace_role(uuid, public.workspace_role[]) to authenticated;

create function public.create_workspace(
  p_name text,
  p_type public.workspace_type,
  p_base_currency text default 'USD',
  p_legal_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  requesting_user uuid := (select auth.uid());
  new_workspace_id uuid;
  normalized_currency text := upper(btrim(coalesce(p_base_currency, 'USD')));
begin
  if requesting_user is null then
    raise exception 'Authentication is required to create a workspace'
      using errcode = '42501';
  end if;

  if p_name is null or length(btrim(p_name)) not between 1 and 120 then
    raise exception 'Workspace name must be between 1 and 120 characters'
      using errcode = '22023';
  end if;

  if normalized_currency !~ '^[A-Z]{3}$' then
    raise exception 'Base currency must be a three-letter code'
      using errcode = '22023';
  end if;

  if p_type = 'business'
    and (p_legal_name is null or length(btrim(p_legal_name)) not between 1 and 200)
  then
    raise exception 'A legal name is required for a Business workspace'
      using errcode = '22023';
  end if;

  insert into public.workspaces (name, type, base_currency, created_by)
  values (btrim(p_name), p_type, normalized_currency, requesting_user)
  returning id into new_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, requesting_user, 'owner');

  if p_type = 'business' then
    insert into public.organizations (workspace_id, legal_name)
    values (new_workspace_id, btrim(p_legal_name));
  end if;

  return new_workspace_id;
end;
$$;

revoke all on function public.create_workspace(
  text,
  public.workspace_type,
  text,
  text
) from public, anon;
grant execute on function public.create_workspace(
  text,
  public.workspace_type,
  text,
  text
) to authenticated;

create function public.log_wallet_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  logged_action text;
  logged_changes jsonb;
begin
  if tg_op = 'INSERT' then
    logged_action := 'wallet.created';
    logged_changes := jsonb_build_object(
      'network', new.network,
      'address', new.address,
      'label', new.label,
      'purpose', new.purpose,
      'status', new.status
    );
  else
    logged_action := case
      when old.status is distinct from new.status and new.status = 'archived'
        then 'wallet.archived'
      when old.status is distinct from new.status and old.status = 'archived'
        then 'wallet.restored'
      else 'wallet.updated'
    end;
    logged_changes := jsonb_strip_nulls(jsonb_build_object(
      'network', case when old.network is distinct from new.network
        then jsonb_build_object('old', old.network, 'new', new.network) end,
      'address', case when old.address is distinct from new.address
        then jsonb_build_object('old', old.address, 'new', new.address) end,
      'label', case when old.label is distinct from new.label
        then jsonb_build_object('old', old.label, 'new', new.label) end,
      'purpose', case when old.purpose is distinct from new.purpose
        then jsonb_build_object('old', old.purpose, 'new', new.purpose) end,
      'owner_id', case when old.owner_id is distinct from new.owner_id
        then jsonb_build_object('old', old.owner_id, 'new', new.owner_id) end,
      'notes', case when old.notes is distinct from new.notes
        then jsonb_build_object('old', old.notes, 'new', new.notes) end,
      'status', case when old.status is distinct from new.status
        then jsonb_build_object('old', old.status, 'new', new.status) end
    ));
  end if;

  insert into public.audit_logs (
    workspace_id,
    actor_id,
    action,
    target_type,
    target_id,
    change_data
  )
  values (
    new.workspace_id,
    (select auth.uid()),
    logged_action,
    'wallet',
    new.id::text,
    logged_changes
  );

  return new;
end;
$$;

revoke all on function public.log_wallet_change() from public, anon, authenticated;

create trigger wallets_write_audit
after insert or update on public.wallets
for each row execute function public.log_wallet_change();

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.organizations enable row level security;
alter table public.wallets enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.profiles, public.workspaces, public.workspace_members,
  public.organizations, public.wallets, public.audit_logs from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name, preferences) on public.profiles to authenticated;
grant select on public.workspaces to authenticated;
grant update (name, base_currency) on public.workspaces to authenticated;
grant select on public.workspace_members to authenticated;
grant select on public.organizations to authenticated;
grant update (legal_name, business_type, metadata) on public.organizations to authenticated;
grant select on public.wallets to authenticated;
grant insert (workspace_id, network, address, label, purpose, owner_id, notes, status, created_by)
  on public.wallets to authenticated;
grant update (label, purpose, owner_id, notes, status) on public.wallets to authenticated;
grant select on public.audit_logs to authenticated;

create policy profiles_select_own
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy profiles_update_own
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy workspaces_select_member
on public.workspaces for select to authenticated
using ((select public.is_workspace_member(id)));

create policy workspaces_update_admin
on public.workspaces for update to authenticated
using ((select public.has_workspace_role(
  id,
  array['owner', 'admin']::public.workspace_role[]
)))
with check ((select public.has_workspace_role(
  id,
  array['owner', 'admin']::public.workspace_role[]
)));

create policy workspace_members_select_member
on public.workspace_members for select to authenticated
using ((select public.is_workspace_member(workspace_id)));

create policy organizations_select_member
on public.organizations for select to authenticated
using ((select public.is_workspace_member(workspace_id)));

create policy organizations_update_admin
on public.organizations for update to authenticated
using ((select public.has_workspace_role(
  workspace_id,
  array['owner', 'admin']::public.workspace_role[]
)))
with check ((select public.has_workspace_role(
  workspace_id,
  array['owner', 'admin']::public.workspace_role[]
)));

create policy wallets_select_member
on public.wallets for select to authenticated
using ((select public.is_workspace_member(workspace_id)));

create policy wallets_insert_finance_manager
on public.wallets for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (select public.has_workspace_role(
    workspace_id,
    array['owner', 'admin', 'finance_manager']::public.workspace_role[]
  ))
);

create policy wallets_update_finance_manager
on public.wallets for update to authenticated
using ((select public.has_workspace_role(
  workspace_id,
  array['owner', 'admin', 'finance_manager']::public.workspace_role[]
)))
with check ((select public.has_workspace_role(
  workspace_id,
  array['owner', 'admin', 'finance_manager']::public.workspace_role[]
)));

create policy audit_logs_select_reviewer
on public.audit_logs for select to authenticated
using ((select public.has_workspace_role(
  workspace_id,
  array['owner', 'admin', 'reviewer']::public.workspace_role[]
)));
