-- Invitation consumption and member-role changes must be atomic and role scoped.
create function public.accept_workspace_invitation(p_token_hash text) returns uuid language plpgsql security definer set search_path='' as $$
declare invitation public.workspace_invitations;
begin
 if auth.uid() is null then raise exception 'Sign in first' using errcode='42501';end if;
 select * into invitation from public.workspace_invitations where token_hash=p_token_hash for update;
 if not found or invitation.accepted_at is not null or invitation.expires_at<=now() then raise exception 'Invitation is expired or already used' using errcode='22023';end if;
 if invitation.role='owner' then raise exception 'Owner invitations are not supported' using errcode='42501';end if;
 insert into public.workspace_members(workspace_id,user_id,role,invited_by) values(invitation.workspace_id,auth.uid(),invitation.role,invitation.invited_by) on conflict(workspace_id,user_id) do nothing;
 update public.workspace_invitations set accepted_at=now(),accepted_by=auth.uid() where id=invitation.id;
 insert into public.audit_logs(workspace_id,actor_id,action,target_type,target_id) values(invitation.workspace_id,auth.uid(),'invitation.accepted','workspace_invitation',invitation.id::text);
 return invitation.workspace_id;
end $$;
revoke all on function public.accept_workspace_invitation(text) from public,anon;
grant execute on function public.accept_workspace_invitation(text) to authenticated;

revoke update(role) on public.workspace_members from authenticated;
create function public.change_workspace_member_role(p_workspace_id uuid,p_user_id uuid,p_role public.workspace_role) returns void language plpgsql security definer set search_path='' as $$
declare actor_role public.workspace_role;target_role public.workspace_role;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_workspace_id::text,0));
 select role into actor_role from public.workspace_members where workspace_id=p_workspace_id and user_id=auth.uid();
 select role into target_role from public.workspace_members where workspace_id=p_workspace_id and user_id=p_user_id;
 if actor_role is null or actor_role not in ('owner','admin') or target_role is null or target_role='owner' or p_role='owner' then raise exception 'This member role cannot be changed' using errcode='42501';end if;
 if actor_role='admin' and (target_role='admin' or p_role='admin') then raise exception 'Only the owner can manage administrators' using errcode='42501';end if;
 update public.workspace_members set role=p_role where workspace_id=p_workspace_id and user_id=p_user_id;
 insert into public.audit_logs(workspace_id,actor_id,action,target_type,target_id,change_data) values(p_workspace_id,auth.uid(),'member.role_changed','workspace_member',p_user_id::text,jsonb_build_object('before',target_role,'after',p_role));
end $$;
revoke all on function public.change_workspace_member_role(uuid,uuid,public.workspace_role) from public,anon;
grant execute on function public.change_workspace_member_role(uuid,uuid,public.workspace_role) to authenticated;
