begin;
select set_config('test.owner',public.ensure_privy_identity('did:privy:moneta_import_probe_owner','Import test')::text,true);
select set_config('test.other',public.ensure_privy_identity('did:privy:moneta_import_probe_other','Other test')::text,true);
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('test.owner'),true);
select set_config('test.workspace',public.create_workspace('Import isolation test','personal','USD',null)::text,true);
insert into public.wallets(workspace_id,network,address,label,created_by) values(current_setting('test.workspace')::uuid,'solana','11111111111111111111111111111111','Test public wallet',current_setting('test.owner')::uuid);
select set_config('test.wallet',(select id::text from public.wallets where workspace_id=current_setting('test.workspace')::uuid),true);
select public.enqueue_wallet_import(current_setting('test.wallet')::uuid);
select public.enqueue_wallet_import(current_setting('test.wallet')::uuid);
do $$ begin
 if (select count(*) from public.ingestion_jobs where wallet_id=current_setting('test.wallet')::uuid)<>1 then raise exception 'Duplicate import jobs';end if;
end $$;
reset role;
insert into public.financial_events(workspace_id,wallet_id,source_id,transaction_hash,network,occurred_at,event_type,raw_data)
values(current_setting('test.workspace')::uuid,current_setting('test.wallet')::uuid,'test-event','test-signature','solana',now(),'transfer','{}');
select set_config('test.event',(select id::text from public.financial_events where wallet_id=current_setting('test.wallet')::uuid),true);
set local role authenticated;
select public.review_financial_event(current_setting('test.event')::uuid,'expense','Verified test classification');
do $$ begin
 if (select count(*) from public.classification_reviews where event_id=current_setting('test.event')::uuid)<>1 then raise exception 'Missing review history';end if;
 if (select classification from public.financial_events where id=current_setting('test.event')::uuid)<>'expense' then raise exception 'Classification did not update';end if;
end $$;
select set_config('request.jwt.claim.sub',current_setting('test.other'),true);
do $$ begin
 if (select count(*) from public.financial_events where id=current_setting('test.event')::uuid)<>0 then raise exception 'Cross-workspace event leak';end if;
 if (select count(*) from public.ingestion_jobs where wallet_id=current_setting('test.wallet')::uuid)<>0 then raise exception 'Cross-workspace import leak';end if;
 begin perform public.review_financial_event(current_setting('test.event')::uuid,'income','Invalid cross-user review');raise exception 'Unauthorized review succeeded';exception when insufficient_privilege then null;end;
end $$;
rollback;
