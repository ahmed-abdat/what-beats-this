-- Fixes from the host-controls auth review (2026-12-10).

-- P2: hiding the reigning entry also clears it from the throne.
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
      champion_house = null, defences = 0, crowned_at = clock_timestamp(), updated_at = clock_timestamp()
    where id = 1 and champion_player = v_c.player and champion_label = v_c.label
      and champion_score = v_c.score;
  end if;
end;
$$;

-- P2: a kicked champion loses the throne.
create or replace function public.host_kick_player(p_player uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_host() then raise exception 'host only'; end if;

  perform 1 from public.throne where id = 1 for update;
  update public.players set banned = true where id = p_player;
  update public.throne set champion_label = 'Nobody', champion_score = 0, champion_joke = null,
    champion_image_url = null, champion_player = null, champion_name = null,
    champion_house = null, defences = 0, crowned_at = clock_timestamp(), updated_at = clock_timestamp()
  where id = 1 and champion_player = p_player;
end;
$$;

-- P2: a banned winner cannot decree the next law.
create or replace function public.decree_law(p_law text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.rounds;
  v_throne public.throne;
  v_now timestamptz;
begin
  if p_law is null or p_law not in ('SOFTER', 'SHINIER', 'ROUNDER', 'MORE COLORFUL', 'SMALLER', 'STRANGER') then
    raise exception 'unknown law';
  end if;
  select * into v_throne from public.throne where id = 1 for update;
  if v_throne.status <> 'live' then
    raise exception 'court closed';
  end if;
  v_now := clock_timestamp();
  select * into v_round from public.rounds
  where game_started_at = v_throne.game_started_at and round_no = v_throne.round_no - 1
  for update;
  if v_round.id is null or v_round.winner_player is distinct from auth.uid() then
    raise exception 'only the last winner decrees';
  end if;
  if exists (select 1 from public.players where id = auth.uid() and banned) then
    raise exception 'banned';
  end if;
  if v_round.decreed_law is not null then
    raise exception 'already decreed';
  end if;
  if v_throne.champion_player is not null or v_now > v_throne.round_ends_at - make_interval(secs => v_throne.round_clock_seconds - 12) then
    raise exception 'too late';
  end if;
  update public.rounds set decreed_law = p_law where id = v_round.id;
  update public.throne
     set law = p_law, round_ends_at = v_now + make_interval(secs => v_throne.round_seconds),
         round_clock_seconds = v_throne.round_seconds, crowned_at = v_now
   where id = 1;
  return p_law;
end;
$$;

-- P3: pause only a live round (pausing the lobby froze a zero-length round).
create or replace function public.host_set_status(p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
  v_now timestamptz;
begin
  if not public.is_host() then raise exception 'host only'; end if;

  if p_status is null or p_status not in ('lobby', 'live', 'paused', 'ended') then
    raise exception 'unknown status';
  end if;

  select * into v_throne from public.throne where id = 1 for update;
  if p_status = v_throne.status then
    return;
  end if;
  v_now := clock_timestamp();

  if p_status = 'paused' and v_throne.status <> 'live' then
    raise exception 'only a live court can pause';
  elsif p_status = 'paused' then
    update public.throne set status = p_status, paused_at = v_now, updated_at = v_now,
      paused_remaining_ms = greatest(0, floor(extract(epoch from (round_ends_at - v_now)) * 1000))::integer
    where id = 1;
  elsif p_status = 'live' and v_throne.status = 'paused' then
    update public.throne set status = p_status, updated_at = v_now,
      round_ends_at = v_now + paused_remaining_ms * interval '1 millisecond',
      crowned_at = crowned_at + (v_now - paused_at),
      paused_at = null, paused_remaining_ms = null
    where id = 1;
  elsif p_status = 'live' then
    update public.throne set status = p_status, updated_at = v_now,
      round_started_at = v_now, round_clock_seconds = round_seconds,
      round_ends_at = v_now + make_interval(secs => round_seconds), crowned_at = v_now,
      champion_label = 'Nobody', champion_score = 0, champion_joke = null,
      champion_image_url = null, champion_player = null, champion_name = null,
      champion_house = null, defences = 0
    where id = 1;
  else
    update public.throne set status = p_status, updated_at = v_now,
      paused_at = null, paused_remaining_ms = null
    where id = 1;
  end if;
end;
$$;

-- P3: the throne is read-only for clients (RLS already blocks writes; this also removes TRUNCATE).
revoke all on table public.throne from anon, authenticated;
grant select on table public.throne to anon, authenticated;
