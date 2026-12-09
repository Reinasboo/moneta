-- Human labels are workspace-scoped context for counterparties and wallet purposes.
create table public.wallet_labels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  address text not null check (length(btrim(address)) between 32 and 64),
  label text not null check (length(btrim(label)) between 1 and 120),
  purpose text check (purpose is null or length(btrim(purpose)) <= 120),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique(workspace_id,address)
);
alter table public.wallet_labels enable row level security;
revoke all on public.wallet_labels from anon;
grant select, insert, update, delete on public.wallet_labels to authenticated;
create policy wallet_labels_member on public.wallet_labels for all to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create index wallet_labels_workspace_idx on public.wallet_labels(workspace_id,address);
