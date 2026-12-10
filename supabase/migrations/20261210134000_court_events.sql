-- Verdict announcements for the stage screen. Written only by the judge Edge Function (service role),
-- so no client can make the projector show or speak arbitrary text.
create table public.court_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('verdict', 'rejected')),
  label text check (char_length(label) <= 60),
  score smallint check (score between 0 and 100),
  joke text not null check (char_length(joke) <= 200),
  name text,
  house text check (house in ('gold', 'indigo')),
  crowned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.court_events enable row level security;
create policy "anyone reads court events" on public.court_events
  for select to anon, authenticated using (true);
revoke all on table public.court_events from public, anon, authenticated;
grant select on table public.court_events to anon, authenticated;
grant insert on table public.court_events to service_role;

alter publication supabase_realtime add table public.court_events;
