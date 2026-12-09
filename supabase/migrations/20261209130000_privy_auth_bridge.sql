alter table public.profiles
  drop constraint if exists profiles_id_fkey;

alter table public.workspace_members
  drop constraint if exists workspace_members_user_id_fkey,
  drop constraint if exists workspace_members_invited_by_fkey;
alter table public.workspace_members
  add constraint workspace_members_user_id_fkey
    foreign key (user_id) references public.profiles (id) on delete cascade,
  add constraint workspace_members_invited_by_fkey
    foreign key (invited_by) references public.profiles (id) on delete set null;

alter table public.workspaces
  drop constraint if exists workspaces_created_by_fkey;
alter table public.workspaces
  add constraint workspaces_created_by_fkey
    foreign key (created_by) references public.profiles (id) on delete restrict;

alter table public.wallets
  drop constraint if exists wallets_owner_id_fkey,
  drop constraint if exists wallets_created_by_fkey;
alter table public.wallets
  add constraint wallets_owner_id_fkey
    foreign key (owner_id) references public.profiles (id) on delete set null,
  add constraint wallets_created_by_fkey
    foreign key (created_by) references public.profiles (id) on delete restrict;

alter table public.audit_logs
  drop constraint if exists audit_logs_actor_id_fkey;
alter table public.audit_logs
  add constraint audit_logs_actor_id_fkey
    foreign key (actor_id) references public.profiles (id) on delete set null;

create table public.privy_identities (
  subject text primary key
    check (subject ~ '^did:privy:[^[:space:][:cntrl:]]{1,246}$'),
  user_id uuid not null unique
    references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.privy_identities enable row level security;
revoke all on public.privy_identities from anon, authenticated;
grant all on public.privy_identities to service_role;

create function public.ensure_privy_identity(
  p_subject text,
  p_display_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  mapped_user_id uuid;
begin
  if p_subject is null
    or length(p_subject) > 256
    or p_subject !~ '^did:privy:[^[:space:][:cntrl:]]{1,246}$'
  then
    raise exception 'A valid Privy subject is required'
      using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_subject, 0));

  select identity.user_id
  into mapped_user_id
  from public.privy_identities as identity
  where identity.subject = p_subject;

  if found then
    return mapped_user_id;
  end if;

  mapped_user_id := gen_random_uuid();
  insert into public.profiles (id, display_name)
  values (
    mapped_user_id,
    left(btrim(coalesce(p_display_name, '')), 120)
  );
  insert into public.privy_identities (subject, user_id)
  values (p_subject, mapped_user_id);

  return mapped_user_id;
end;
$$;

revoke all on function public.ensure_privy_identity(text, text)
  from public, anon, authenticated;
grant execute on function public.ensure_privy_identity(text, text)
  to service_role;
