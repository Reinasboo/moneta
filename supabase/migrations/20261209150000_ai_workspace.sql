create table public.ai_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  default_model text,
  temperature numeric not null default 0.1 check (temperature >= 0 and temperature <= 1),
  system_notes text not null default '' check (length(system_notes) <= 4000),
  updated_at timestamptz not null default now()
);
create table public.ai_memories (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete cascade, kind text not null check (kind in ('preference','context','correction')),
  content text not null check (length(btrim(content)) between 1 and 2000), source text not null default 'user', confidence numeric not null default 1 check (confidence >= 0 and confidence <= 1),
  created_at timestamptz not null default now()
);
create index ai_memories_user_workspace_idx on public.ai_memories(user_id, workspace_id, created_at desc);
alter table public.ai_preferences enable row level security;
alter table public.ai_memories enable row level security;
revoke all on public.ai_preferences, public.ai_memories from anon, authenticated;
grant select, insert, update on public.ai_preferences to authenticated;
grant select, insert, update, delete on public.ai_memories to authenticated;
create policy ai_preferences_own on public.ai_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ai_memories_own on public.ai_memories for all to authenticated using (user_id = auth.uid() and (workspace_id is null or public.is_workspace_member(workspace_id))) with check (user_id = auth.uid() and (workspace_id is null or public.is_workspace_member(workspace_id)));
create trigger ai_preferences_touch_updated_at before update on public.ai_preferences for each row execute function public.touch_updated_at();
