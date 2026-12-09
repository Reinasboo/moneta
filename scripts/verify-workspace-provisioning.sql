begin;
select set_config('test.owner', public.ensure_privy_identity('did:privy:moneta_provisioning_probe_owner', 'Provisioning probe')::text, true);
select set_config('test.other', public.ensure_privy_identity('did:privy:moneta_provisioning_probe_other', 'Isolation probe')::text, true);
set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('test.owner'), true);
select set_config('test.workspace', public.create_workspace('Provisioning probe', 'personal', 'NGN', null)::text, true);
do $$ begin
  if (select count(*) from public.workspaces where id = current_setting('test.workspace')::uuid and base_currency = 'NGN') <> 1 then
    raise exception 'Workspace creation or currency persistence failed';
  end if;
  if (select count(*) from public.workspace_members where workspace_id = current_setting('test.workspace')::uuid and user_id = current_setting('test.owner')::uuid and role = 'owner') <> 1 then
    raise exception 'Workspace ownership missing';
  end if;
end $$;
select set_config('request.jwt.claim.sub', current_setting('test.other'), true);
do $$ begin
  if (select count(*) from public.workspaces where id = current_setting('test.workspace')::uuid) <> 0 then
    raise exception 'Workspace isolation failed';
  end if;
end $$;
rollback;
