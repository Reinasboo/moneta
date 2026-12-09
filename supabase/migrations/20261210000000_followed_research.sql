create table public.followed_research (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 pool text not null check(length(pool) between 32 and 64), question text not null check(length(question) between 1 and 300),
 created_at timestamptz not null default now(), unique(user_id,pool)
);
alter table public.followed_research enable row level security;
grant select,insert,delete on public.followed_research to authenticated;
create policy followed_research_own on public.followed_research for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
