-- Administrative identities are provisioned out of band, never through the client.
create schema admin_internal;
revoke all on schema admin_internal from public, anon, authenticated;
grant usage on schema admin_internal to authenticated;

create table admin_internal.members (
  user_id uuid primary key references auth.users on delete cascade,
  granted_at timestamptz not null default now()
);
alter table admin_internal.members enable row level security;
revoke all on admin_internal.members from public, anon, authenticated;

alter table public.beta_feedback
  add column status text not null default 'new' check(status in ('new','working','resolved','dismissed')),
  add column priority text not null default 'normal' check(priority in ('low','normal','high','urgent')),
  add column note text not null default '' check(length(note)<=2000),
  add column revision integer not null default 1,
  add column updated_at timestamptz,
  add column updated_by uuid references auth.users on delete set null;
create index feedback_newest on public.beta_feedback(created_at desc,id);
create index feedback_status on public.beta_feedback(status, created_at desc);
create index feedback_editor on public.beta_feedback(updated_by);

-- One signal per signed-in user, error family and ten-minute window.
create table public.app_signals (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check(kind in ('render','runtime','promise','catalog','sync','audio')),
  screen smallint not null check(screen between 0 and 15),
  version text not null check(version ~ '^B[0-9.]{1,10}$'),
  recorded_at timestamptz not null default now(),
  slot bigint not null default floor(extract(epoch from now())/600),
  primary key(user_id,kind,slot)
);
create index signals_recent on public.app_signals(recorded_at desc);
alter table public.app_signals enable row level security;
revoke all on public.app_signals from public, anon, authenticated;
grant insert(kind,screen,version) on public.app_signals to authenticated;
create policy report_signal on public.app_signals for insert to authenticated
with check(user_id=(select auth.uid()));

-- Only this private function reads across accounts. Never return identities or progress rows.
create function admin_internal.portal(action text, args jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  output jsonb;
  permitted boolean;
begin
  select exists (
    select 1 from admin_internal.members m
    join auth.sessions s on s.user_id=m.user_id
    where m.user_id=actor and s.id=(auth.jwt()->>'session_id')::uuid
    and (s.not_after is null or s.not_after>now())
  ) into permitted;
  if action='access' then return to_jsonb(permitted); end if;
  if not permitted then raise insufficient_privilege using message='Admin access required'; end if;

  if action='edit' then
    update public.beta_feedback set
      status=args->>'status',priority=args->>'priority',note=btrim(args->>'note'),
      updated_by=actor,updated_at=now(),revision=revision+1
    where id=(args->>'id')::uuid and revision=(args->>'revision')::int
    returning jsonb_build_object('revision',revision,'updated_at',updated_at) into output;
    if not found then raise exception 'Stale ticket' using errcode='P0002'; end if;
    return output;
  elsif action='list' then
    with hits as (
      select id,created_at,category,page,subject,message,version,status,priority,note,revision,updated_at
      from public.beta_feedback
      where (coalesce(args->>'status','')='' or status=args->>'status')
        and (coalesce(args->>'category','')='' or category=args->>'category')
        and (coalesce(args->>'priority','')='' or priority=args->>'priority')
        and strpos(lower(concat_ws(' ',id,subject,message,note,page,version)),lower(left(coalesce(args->>'q',''),100)))>0
    ), batch as (
      select * from hits
      order by case when args->>'sort'='priority' then
        case priority when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end end,
        created_at desc,id
      limit 15 offset greatest(0,coalesce((args->>'offset')::int,0))
    )
    select jsonb_build_object('total',(select count(*) from hits),
      'items',coalesce((select jsonb_agg(batch) from batch),'[]'::jsonb)) into output;
    return output;
  elsif action='summary' then
    delete from public.app_signals where recorded_at < now()-interval '30 days';
    with dates as (
      select today-n as d,to_char(today-n,'YYYY-FMMM-FMDD') as key from generate_series(0,29) n
    ), activity as (
      select d,p.user_id
      from dates cross join public.learner_progress p
      where (p.progress->'days') ? dates.key or (p.progress->'activity') ? dates.key
    ), daily as (
      select d,(select count(*) from activity a where a.d=dates.d) as active,
        (select count(*) from auth.users u where (u.created_at at time zone 'Asia/Ho_Chi_Minh')::date=dates.d) as joined
      from dates
    ), incidents as (
      select kind,screen,version,count(*) as hits,max(recorded_at) as latest
      from public.app_signals where recorded_at>=now()-interval '24 hours'
      group by kind,screen,version
    )
    select jsonb_build_object(
      'time',now(),
      'users',(select count(*) from auth.users),
      'synced',(select count(*) from public.learner_progress),
      'plans',(select count(*) from public.learner_progress where jsonb_typeof(progress->'plan')='object'),
      'active7',(select count(distinct user_id) from activity where d>=today-6),
      'active30',(select count(distinct user_id) from activity),
      'daily',(select jsonb_agg(daily order by d) from daily),
      'total',(select count(*) from public.beta_feedback),
      'new',(select count(*) from public.beta_feedback where status='new'),
      'working',(select count(*) from public.beta_feedback where status='working'),
      'urgent',(select count(*) from public.beta_feedback where status in ('new','working') and priority='urgent'),
      'incidents',coalesce((select jsonb_agg(incidents order by latest desc) from incidents),'[]'::jsonb)
    ) into output;
    return output;
  end if;
  raise exception 'Unsupported action';
end;
$$;
revoke all on function admin_internal.portal(text,jsonb) from public,anon,authenticated;
grant execute on function admin_internal.portal(text,jsonb) to authenticated;

create function public.admin_portal(action text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path = ''
as $$ select admin_internal.portal(action,args) $$;
revoke all on function public.admin_portal(text,jsonb) from public,anon,authenticated;
grant execute on function public.admin_portal(text,jsonb) to authenticated;
