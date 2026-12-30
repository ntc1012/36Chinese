-- Optional test cohorts. No change to public study or guest permissions.
create table admin_internal.beta_invites (
  code uuid primary key default gen_random_uuid(),
  label text not null check(length(btrim(label)) between 1 and 60),
  capacity integer not null check(capacity between 1 and 100),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '14 days'),
  closed_at timestamptz
);
create table admin_internal.beta_testers (
  user_id uuid primary key references auth.users on delete cascade,
  invite uuid not null references admin_internal.beta_invites,
  joined_at timestamptz not null default now(),
  lesson_at timestamptz,
  rating smallint check(rating between 1 and 5)
);
create index testers_by_invite on admin_internal.beta_testers(invite);
alter table admin_internal.beta_invites enable row level security;
alter table admin_internal.beta_testers enable row level security;
revoke all on admin_internal.beta_invites,admin_internal.beta_testers from public,anon,authenticated;

create function admin_internal.cohort(action text,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 invitation admin_internal.beta_invites;
 result jsonb;
begin
 if actor is null or not exists(
   select 1 from auth.sessions s where s.user_id=actor and s.id=(auth.jwt()->>'session_id')::uuid
   and (s.not_after is null or s.not_after>now())
 ) then raise insufficient_privilege; end if;

 if action in ('groups','create','close') then
   if admin_internal.portal('access','{}') is distinct from 'true'::jsonb then raise insufficient_privilege; end if;
   if action='create' then
     insert into admin_internal.beta_invites(label,capacity)
     values (btrim(args->>'label'),(args->>'capacity')::int);
   elsif action='close' then
     update admin_internal.beta_invites set closed_at=now()
     where code=(args->>'code')::uuid and closed_at is null;
   end if;
   select coalesce(jsonb_agg(records order by created_at desc),'[]') into result from (
     select i.code,i.label,i.capacity,i.created_at,i.expires_at,
       (i.closed_at is not null or i.expires_at<=now()) as closed,
       count(t.user_id) as members,count(t.lesson_at) as completed,
       count(t.rating) as ratings,round(avg(t.rating),1) as score,
       count(*) filter(where exists(select 1 from public.beta_feedback f
         where f.user_id=t.user_id and f.created_at>=t.joined_at)) as responded
     from admin_internal.beta_invites i left join admin_internal.beta_testers t on t.invite=i.code
     group by i.code
   ) records;
   return result;
 end if;

 if action='leave' then
   delete from admin_internal.beta_testers where user_id=actor;
 elsif action='join' then
   if not exists(select 1 from auth.identities where user_id=actor and provider='google') then raise insufficient_privilege; end if;
   if not exists(select 1 from admin_internal.beta_testers where user_id=actor) then
     select * into invitation from admin_internal.beta_invites where code=(args->>'code')::uuid for update;
     if not found or invitation.closed_at is not null or invitation.expires_at<=clock_timestamp()
       or (select count(*) from admin_internal.beta_testers where invite=invitation.code)>=invitation.capacity
       then return jsonb_build_object('unavailable',true); end if;
     insert into admin_internal.beta_testers(user_id,invite) values(actor,invitation.code)
       on conflict(user_id) do nothing;
   end if;
 elsif action='complete' then
   update admin_internal.beta_testers set lesson_at=now() where user_id=actor and lesson_at is null;
 elsif action='rate' then
   update admin_internal.beta_testers set rating=(args->>'rating')::smallint
   where user_id=actor and lesson_at is not null;
 elsif action<>'me' or action is null then raise exception 'Unknown action';
 end if;
 select jsonb_build_object('label',i.label,'completed',t.lesson_at is not null,'rating',t.rating)
 into result from admin_internal.beta_testers t join admin_internal.beta_invites i on i.code=t.invite where user_id=actor;
 return coalesce(result,'{}'::jsonb);
end $$;
revoke all on function admin_internal.cohort(text,jsonb) from public,anon,authenticated;
grant execute on function admin_internal.cohort(text,jsonb) to authenticated;
create function public.beta_cohort(action text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select admin_internal.cohort(action,args)
$$;
revoke all on function public.beta_cohort(text,jsonb) from public,anon,authenticated;
grant execute on function public.beta_cohort(text,jsonb) to authenticated;
