begin;

select plan(5);

set local role service_role;
select set_config(
  'test.privy_user_id',
  public.ensure_privy_identity('did:privy:moneta_test_user_001', 'Test User')::text,
  true
);

select matches(
  current_setting('test.privy_user_id'),
  '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
  'Privy identities map to internal UUID user IDs'
);

select is(
  public.ensure_privy_identity('did:privy:moneta_test_user_001', 'Changed Name')::text,
  current_setting('test.privy_user_id'),
  'repeated identity provisioning returns the same internal user'
);

select is(
  (select display_name
    from public.profiles
    where id = current_setting('test.privy_user_id')::uuid),
  'Test User',
  'existing identity provisioning does not overwrite the profile'
);

select is(
  (select count(*)::integer
    from public.privy_identities
    where subject = 'did:privy:moneta_test_user_001'),
  1,
  'one Privy subject maps to one identity row'
);

set local role authenticated;
select throws_ok(
  $$select public.ensure_privy_identity('did:privy:untrusted_user_002', null)$$,
  '42501',
  null,
  'authenticated clients cannot provision arbitrary identity mappings'
);

select * from finish();
rollback;
