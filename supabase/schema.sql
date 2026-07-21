-- گھر کا حساب — Supabase schema (SHARED project — sab kuch 'gkh_' prefix se, taake doosre data ko kuch na ho)
-- Auth: anonymous sign-in (har device ko ek uid). RLS: har user sirf apna data.

create table if not exists public.gkh_entries (
  id text primary key,
  user_id uuid not null default auth.uid(),
  entry_date date not null,
  name text not null,
  qty numeric,
  unit text,
  amount integer not null,
  category text not null,
  person text,
  note text,
  created_at bigint not null,
  updated_at bigint not null,
  deleted boolean not null default false
);

create table if not exists public.gkh_budgets (
  id text primary key,
  user_id uuid not null default auth.uid(),
  ym text not null,
  start_amount integer not null,
  updated_at bigint not null
);

create table if not exists public.gkh_notes (
  id text primary key,
  user_id uuid not null default auth.uid(),
  note_date date not null,
  text text not null,
  updated_at bigint not null,
  deleted boolean not null default false
);

create index if not exists gkh_entries_user_updated on public.gkh_entries (user_id, updated_at);
create index if not exists gkh_budgets_user_updated on public.gkh_budgets (user_id, updated_at);
create index if not exists gkh_notes_user_updated   on public.gkh_notes   (user_id, updated_at);

alter table public.gkh_entries enable row level security;
alter table public.gkh_budgets enable row level security;
alter table public.gkh_notes   enable row level security;

drop policy if exists gkh_own_entries on public.gkh_entries;
create policy gkh_own_entries on public.gkh_entries
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists gkh_own_budgets on public.gkh_budgets;
create policy gkh_own_budgets on public.gkh_budgets
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists gkh_own_notes on public.gkh_notes;
create policy gkh_own_notes on public.gkh_notes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
