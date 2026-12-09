begin;

select plan(8);

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at
)
values
  (
    '00000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'owner@example.test',
    '',
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'other@example.test',
    '',
    now()
  );

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000001',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
select set_config(
  'test.workspace_id',
  public.create_workspace('Test Personal', 'personal', 'USD')::text,
  true
);

select is(
  (select count(*)::integer from public.profiles
    where id = auth.uid()),
  1,
  'new auth users receive a profile row'
);

insert into public.wallets (
  workspace_id,
  network,
  address,
  label,
  created_by
)
values (
  current_setting('test.workspace_id')::uuid,
  'solana',
  '11111111111111111111111111111111',
  'Personal wallet',
  auth.uid()
);

select is(
  (select count(*)::integer from public.wallets
    where workspace_id = current_setting('test.workspace_id')::uuid),
  1,
  'workspace owner can read their registered wallet'
);

select is(
  (select count(*)::integer from public.audit_logs
    where workspace_id = current_setting('test.workspace_id')::uuid
      and action = 'wallet.created'),
  1,
  'wallet creation writes an audit record'
);

update public.wallets
set status = 'archived'
where workspace_id = current_setting('test.workspace_id')::uuid
  and address = '11111111111111111111111111111111';

select is(
  (select status::text from public.wallets
    where workspace_id = current_setting('test.workspace_id')::uuid
      and address = '11111111111111111111111111111111'),
  'archived',
  'workspace owner can archive a wallet'
);

select is(
  (select count(*)::integer from public.audit_logs
    where workspace_id = current_setting('test.workspace_id')::uuid
      and action = 'wallet.archived'),
  1,
  'wallet archival writes an audit record'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000002',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',
  true
);
select set_config(
  'test.other_workspace_id',
  public.create_workspace('Other Personal', 'personal', 'USD')::text,
  true
);

select is(
  (select count(*)::integer from public.wallets
    where workspace_id = current_setting('test.workspace_id')::uuid),
  0,
  'a different user cannot read another workspace wallet'
);

select throws_ok(
  $$insert into public.wallets
    (workspace_id, network, address, label, created_by)
    values (
      current_setting('test.workspace_id')::uuid,
      'solana',
      '11111111111111111111111111111112',
      'Unauthorized wallet',
      auth.uid()
    )$$,
  '42501',
  null,
  'a different user cannot write to another workspace'
);

select is(
  (select role::text from public.workspace_members
    where workspace_id = current_setting('test.other_workspace_id')::uuid
      and user_id = auth.uid()),
  'owner',
  'workspace creation assigns its creator as owner'
);

select * from finish();
rollback;
