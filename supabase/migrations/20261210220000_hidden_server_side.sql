-- Hidden entries are filtered by the database, not only by the stage client.
-- Hosts still see them (the console marks them). Clients refetch the feed when feed_rev changes,
-- because realtime cannot deliver an UPDATE that makes a row invisible.
alter table public.throne add column feed_rev integer not null default 0;

drop policy "anyone reads challenges" on public.challenges;
create policy "anon reads visible challenges" on public.challenges
  for select to anon using (not hidden);
create policy "users read visible challenges, hosts read all" on public.challenges
  for select to authenticated using (not hidden or (select public.is_host()));

drop policy "anyone reads court events" on public.court_events;
create policy "anon reads visible court events" on public.court_events
  for select to anon using (not hidden);
create policy "users read visible court events, hosts read all" on public.court_events
  for select to authenticated using (not hidden or (select public.is_host()));

create or replace function public.host_hide_challenge(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_c public.challenges;
begin
  if not public.is_host() then raise exception 'host only'; end if;

  perform 1 from public.throne where id = 1 for update;
  update public.challenges set hidden = true where id = p_id returning * into v_c;
  update public.court_events set hidden = true where challenge_id = p_id;
  if v_c.id is not null then
    update public.throne set champion_label = 'Nobody', champion_score = 0, champion_joke = null,
      champion_image_url = null, champion_player = null, champion_name = null,
      champion_house = null, defences = 0, crowned_at = clock_timestamp()
    where id = 1 and champion_player = v_c.player and champion_label = v_c.label
      and champion_score = v_c.score;
    update public.throne set feed_rev = feed_rev + 1, updated_at = clock_timestamp() where id = 1;
  end if;
end;
$$;
