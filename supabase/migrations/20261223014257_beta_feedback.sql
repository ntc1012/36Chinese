create table public.beta_feedback (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 time_slot bigint not null default floor(extract(epoch from now()) / 30),
 category text not null check (category in ('idea','bug','word','translation','audio')),
 page text not null check (page ~ '^/[a-z]*$' and length(page) <= 40),
 subject text not null default '' check (length(subject) <= 200),
 message text not null check (length(btrim(message)) between 5 and 1500),
 version text not null default 'B01' check (length(version) between 1 and 16),
 unique(user_id,time_slot)
);
alter table public.beta_feedback enable row level security;
revoke all on public.beta_feedback from public, anon, authenticated;
grant insert(category,page,subject,message,version) on public.beta_feedback to authenticated;
create policy submit_feedback on public.beta_feedback for insert to authenticated
with check (user_id = (select auth.uid()));
