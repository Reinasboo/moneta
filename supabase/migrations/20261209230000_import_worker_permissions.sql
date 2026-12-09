-- Service-role RLS bypass does not imply table privileges. The import worker
-- needs wallet metadata to resolve a claimed job and record provider usage.
grant select on public.wallets to service_role;
grant insert on public.api_usage to service_role;
