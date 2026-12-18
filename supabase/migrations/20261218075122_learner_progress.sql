create table public.learner_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  progress jsonb not null check (
    jsonb_typeof(progress) = 'object'
    and progress ?& array['saved','cards','days']
    and jsonb_typeof(progress->'saved') = 'array'
    and jsonb_typeof(progress->'cards') = 'object'
    and jsonb_typeof(progress->'days') = 'object'
    and octet_length(progress::text) <= 2000000
  )
);
alter table public.learner_progress enable row level security;
revoke all on public.learner_progress from public, anon, authenticated;
grant select, insert, update (progress, revision) on public.learner_progress to authenticated;
create policy own_progress on public.learner_progress
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
