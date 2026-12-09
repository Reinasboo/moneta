create table public.telegram_link_tokens (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete cascade, token_hash text not null unique,
  expires_at timestamptz not null, used_at timestamptz, created_at timestamptz not null default now()
);
create table public.telegram_connections (
  id uuid primary key default gen_random_uuid(), telegram_user_id bigint not null unique,
  telegram_username text, user_id uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete set null, linked_at timestamptz not null default now(), last_seen_at timestamptz not null default now()
);
alter table public.telegram_connections add column conversation_id uuid references public.ai_conversations(id) on delete set null;
create index telegram_link_tokens_user_idx on public.telegram_link_tokens(user_id, created_at desc);
create index telegram_connections_user_idx on public.telegram_connections(user_id);
alter table public.telegram_link_tokens enable row level security;
alter table public.telegram_connections enable row level security;
revoke all on public.telegram_link_tokens, public.telegram_connections from anon, authenticated;
grant select, insert, update, delete on public.telegram_link_tokens to authenticated;
grant select, update, delete on public.telegram_connections to authenticated;
create policy telegram_tokens_own on public.telegram_link_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and (workspace_id is null or public.is_workspace_member(workspace_id)));
create policy telegram_connections_own on public.telegram_connections for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and (workspace_id is null or public.is_workspace_member(workspace_id)));
