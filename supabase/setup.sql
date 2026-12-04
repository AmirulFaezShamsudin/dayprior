-- DayPrior cloud backup table.
-- Paste this whole file into Supabase → SQL Editor → New query → Run.

create table if not exists public.backups (
  user_id    uuid        not null default auth.uid() references auth.users on delete cascade,
  kind       text        not null check (kind in ('task', 'series', 'daylog')),
  id         text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

-- Row Level Security: each signed-in user can only see and change their own rows.
alter table public.backups enable row level security;

drop policy if exists "Users manage their own backup rows" on public.backups;
create policy "Users manage their own backup rows"
  on public.backups
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
