create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete cascade, title text not null default 'New conversation' check (length(title) between 1 and 160),
  model text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.ai_messages (
  id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade, role text not null check (role in ('user','assistant')),
  content text not null check (length(content) between 1 and 20000), model text, evidence jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index ai_conversations_user_updated_idx on public.ai_conversations(user_id, updated_at desc);
create index ai_messages_conversation_created_idx on public.ai_messages(conversation_id, created_at asc);
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
revoke all on public.ai_conversations, public.ai_messages from anon, authenticated;
grant select, insert, update, delete on public.ai_conversations to authenticated;
grant select, insert on public.ai_messages to authenticated;
create policy ai_conversations_own on public.ai_conversations for all to authenticated using (user_id = auth.uid() and (workspace_id is null or public.is_workspace_member(workspace_id))) with check (user_id = auth.uid() and (workspace_id is null or public.is_workspace_member(workspace_id)));
create policy ai_messages_own on public.ai_messages for all to authenticated using (user_id = auth.uid() and exists (select 1 from public.ai_conversations conversation where conversation.id = conversation_id and conversation.user_id = auth.uid())) with check (user_id = auth.uid() and exists (select 1 from public.ai_conversations conversation where conversation.id = conversation_id and conversation.user_id = auth.uid()));
create trigger ai_conversations_touch_updated_at before update on public.ai_conversations for each row execute function public.touch_updated_at();
