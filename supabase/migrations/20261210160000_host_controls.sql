begin;

create table public.hosts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.hosts enable row level security;
revoke all on table public.hosts from public, anon, authenticated;
grant select on table public.hosts to authenticated;

create policy "hosts read their own membership" on public.hosts
  for select to authenticated using (user_id = (select auth.uid()));

create function public.is_host()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.jwt() ->> 'is_anonymous') is distinct from 'true'
    and exists (select 1 from public.hosts where user_id = auth.uid());
$$;

revoke all on function public.is_host() from public, anon, service_role;
grant execute on function public.is_host() to authenticated;

alter table public.throne
  add column status text not null default 'live' check (status in ('lobby', 'live', 'paused', 'ended')),
  add column round_seconds smallint not null default 45 check (round_seconds between 20 and 120),
  add column jesters_enabled boolean not null default true,
  add column voice_enabled boolean not null default true,
  add column paused_remaining_ms integer,
  add column paused_at timestamptz,
  add column game_started_at timestamptz not null default now(),
  add column round_started_at timestamptz not null default now(),
  -- A settings change applies the next time the round clock starts.
  add column round_clock_seconds smallint not null default 45;

-- Existing archived rounds belong to the game that was live at migration time.
alter table public.rounds
  add column game_started_at timestamptz not null default now(),
  drop constraint rounds_round_no_key,
  add unique (game_started_at, round_no);

update public.throne as t
set round_started_at = coalesce(
  (select r.ended_at from public.rounds as r where r.round_no = t.round_no - 1),
  t.round_ends_at - make_interval(secs => t.round_seconds)
);

alter table public.players add column banned boolean not null default false;
alter table public.challenges add column hidden boolean not null default false;
alter table public.court_events
  add column hidden boolean not null default false,
  add column challenge_id bigint unique references public.challenges (id);

-- Old announcements have no challenge ID. Link only unambiguous matches.
with matches as (
  select e.id as event_id, c.id as challenge_id,
    count(*) over (partition by e.id) as matching_challenges,
    count(*) over (partition by c.id) as matching_events
  from public.court_events as e
  join public.challenges as c
    on c.created_at <= e.created_at and c.created_at >= e.created_at - interval '10 seconds'
    and c.label = e.label and c.score = e.score and c.joke = e.joke
    and c.name = e.name and c.house = e.house and c.crowned = e.crowned
  where e.kind = 'verdict'
)
update public.court_events as e
set challenge_id = m.challenge_id
from matches as m
where e.id = m.event_id and m.matching_challenges = 1 and m.matching_events = 1;

create or replace function public.advance_round()
returns public.throne
language plpgsql
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
  v_now timestamptz;
  v_worst public.challenges%rowtype;
  v_close public.challenges%rowtype;
begin
  select * into v_throne from public.throne where id = 1 for update;
  v_now := clock_timestamp();
  if v_throne.status <> 'live' or v_now < v_throne.round_ends_at then
    return v_throne;
  end if;

  -- Archive a Jester-held throne without a house win or decree rights.
  if v_throne.champion_player = 'aadd5d5f-be71-4c10-ba47-838ac9496739'::uuid then
    v_throne.champion_house := null;
    v_throne.champion_name := null;
  end if;

  select c.* into v_worst
  from public.challenges as c
  where (c.round_no = v_throne.round_no or c.round_no is null)
    and c.created_at >= v_throne.round_started_at and c.created_at < v_now
    and not c.hidden
  order by c.score, c.id
  limit 1;

  select c.* into v_close
  from public.challenges as c
  where c.round_no = v_throne.round_no and not c.crowned and c.needed > c.score
    and c.created_at >= v_throne.round_started_at and not c.hidden
  order by c.needed - c.score, c.id
  limit 1;

  insert into public.rounds (game_started_at, round_no, law, winner_house, winner_name, winner_label,
    winner_score, winner_image_url, ended_at, worst_label, worst_score, worst_name,
    worst_joke, close_label, close_name, close_margin)
  values (v_throne.game_started_at, v_throne.round_no, v_throne.law, v_throne.champion_house, v_throne.champion_name,
    case when v_throne.champion_house is not null then v_throne.champion_label end,
    case when v_throne.champion_house is not null then v_throne.champion_score end,
    v_throne.champion_image_url, v_now, v_worst.label, v_worst.score, v_worst.name,
    v_worst.joke, v_close.label, v_close.name, v_close.needed - v_close.score);

  update public.throne set
    round_no = v_throne.round_no + 1,
    law = public.next_law(v_throne.law, v_throne.round_no + 1),
    champion_label = 'Nobody',
    champion_score = 0,
    champion_joke = null,
    champion_image_url = null,
    champion_player = null,
    champion_name = null,
    champion_house = null,
    crowned_at = v_now,
    defences = 0,
    gold_wins = v_throne.gold_wins + case when v_throne.champion_house = 'gold' then 1 else 0 end,
    indigo_wins = v_throne.indigo_wins + case when v_throne.champion_house = 'indigo' then 1 else 0 end,
    round_started_at = v_now,
    round_clock_seconds = v_throne.round_seconds,
    round_ends_at = v_now + make_interval(secs => v_throne.round_seconds),
    updated_at = v_now
  where id = 1
  returning * into v_throne;

  return v_throne;
end;
$$;

create or replace function public.claim_judge_attempt(p_player uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_status text;
begin
  perform pg_advisory_xact_lock(hashtext(p_player::text));
  select status into v_status from public.throne where id = 1 for share;
  if v_status <> 'live' then
    raise exception 'court closed';
  end if;
  if exists (select 1 from public.players where id = p_player and banned) then
    raise exception 'banned';
  end if;
  v_now := clock_timestamp();

  if exists (
    select 1 from public.judge_attempts
    where player = p_player and created_at > v_now - interval '8 seconds'
  ) or (
    select count(*) from public.judge_attempts
    where player = p_player and created_at > v_now - interval '1 hour'
  ) >= 30 then
    return false;
  end if;

  insert into public.judge_attempts (player, created_at)
  values (p_player, v_now);

  return true;
end;
$$;

drop function public.judge_challenge(uuid, text, text, smallint, text, text);

create function public.judge_challenge(
  p_player uuid,
  p_law text,
  p_label text,
  p_score smallint,
  p_joke text,
  p_image_url text,
  p_game_started_at timestamptz default null
)
returns table (
  crowned boolean, champion_score smallint, law_changed boolean,
  final_score smallint, name text, house text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
  v_player public.players%rowtype;
  v_challenge_id bigint;
  v_now timestamptz;
  v_effective smallint;
  v_needed smallint;
  v_final_score smallint;
  v_crowned boolean := false;
  v_law_changed boolean;
begin
  v_throne := public.advance_round();
  if v_throne.status <> 'live'
    or (p_game_started_at is not null and p_game_started_at <> v_throne.game_started_at)
  then
    raise exception 'court closed';
  end if;
  if exists (select 1 from public.players where id = p_player and banned) then
    raise exception 'banned';
  end if;
  v_now := clock_timestamp();
  if p_score is null then
    raise exception 'score is required' using errcode = '23502';
  end if;
  v_player := public.get_or_join_player(p_player);
  v_effective := greatest(0, v_throne.champion_score - floor(extract(epoch from (v_now - v_throne.crowned_at))));
  v_needed := v_effective + 3;
  v_final_score := least(p_score, 100, v_effective + 25);
  v_law_changed := v_throne.law is distinct from p_law;

  if not v_law_changed then
    if v_throne.champion_player is null or v_final_score >= v_needed then
      v_crowned := true;
      update public.throne set
        champion_label = p_label,
        champion_score = v_final_score,
        champion_joke = p_joke,
        champion_image_url = p_image_url,
        champion_player = p_player,
        champion_name = v_player.name,
        champion_house = v_player.house,
        crowned_at = v_now,
        defences = 0,
        updated_at = v_now
      where id = 1;
    else
      update public.throne set defences = defences + 1, updated_at = v_now where id = 1;
    end if;
  end if;

  insert into public.challenges (player, law, label, score, joke, crowned, name, house,
    image_url, round_no, needed, created_at)
  values (p_player, p_law, p_label, v_final_score, p_joke, v_crowned, v_player.name,
    v_player.house, case when v_crowned then p_image_url end, v_throne.round_no, v_needed, v_now)
  returning id into v_challenge_id;

  -- The Edge Function supplies the game timestamp and delegates its announcement here.
  if p_game_started_at is not null then
    insert into public.court_events (challenge_id, kind, label, score, joke, name, house, crowned, created_at)
    values (v_challenge_id, 'verdict', left(p_label, 60), v_final_score, left(coalesce(p_joke, ''), 200),
      v_player.name, v_player.house, v_crowned, v_now);
  end if;

  return query select v_crowned, v_effective, v_law_changed, v_final_score, v_player.name, v_player.house;
end;
$$;

revoke all on function public.judge_challenge(uuid, text, text, smallint, text, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.judge_challenge(uuid, text, text, smallint, text, text, timestamptz)
  to service_role;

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

create or replace function public.jester_move()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jester constant uuid := 'aadd5d5f-be71-4c10-ba47-838ac9496739';
  v_no_move constant json := json_build_object('moved', false, 'label', null, 'score', null);
  v_throne public.throne%rowtype;
  v_entry public.jester_library%rowtype;
  v_now timestamptz;
  v_effective smallint;
  v_score smallint;
begin
  select * into v_throne from public.throne where id = 1 for update;
  v_now := clock_timestamp();

  -- The Jester only fills an empty throne; it never takes it from a human.
  if not found
    or v_throne.status <> 'live'
    or not v_throne.jesters_enabled
    or v_throne.champion_player is not null
    or v_now < v_throne.round_ends_at - make_interval(secs => v_throne.round_clock_seconds - 15)
    or v_now >= v_throne.round_ends_at - interval '10 seconds'
  then
    return v_no_move;
  end if;

  if exists (select 1 from public.players where id = v_jester and banned) or exists (
    select 1 from public.challenges as c
    where c.round_no = v_throne.round_no and c.player = v_jester
      and c.created_at >= v_throne.round_started_at
  ) or exists (
    select 1 from public.challenges as c
    where (c.round_no = v_throne.round_no or c.round_no is null)
      and c.created_at >= v_throne.round_started_at
      and c.created_at > v_now - interval '15 seconds'
  ) then
    return v_no_move;
  end if;

  v_effective := greatest(0, v_throne.champion_score - floor(extract(epoch from (v_now - v_throne.crowned_at))));

  select l.* into v_entry
  from public.jester_library as l
  where l.law = v_throne.law and l.score > v_effective
  order by (l.score >= v_effective + 3) desc,
    case when l.score < v_effective + 3 then l.score end,
    random()
  limit 1;

  if not found then
    return v_no_move;
  end if;

  -- The judge applies the score cap and can record a fallback as a defence.
  select verdict.final_score into v_score
  from public.judge_challenge(v_jester, v_throne.law, v_entry.label, v_entry.score, v_entry.joke, null) as verdict;

  -- Show the object's real calibrated score, not the empty-throne cap.
  update public.throne set champion_score = v_entry.score
   where id = 1 and champion_player = v_jester and round_no = v_throne.round_no;
  update public.challenges set score = v_entry.score
   where player = v_jester and round_no = v_throne.round_no
     and created_at >= v_throne.round_started_at;
  v_score := v_entry.score;

  return json_build_object('moved', true, 'label', v_entry.label, 'score', v_score);
end;
$$;

create function public.host_set_status(p_status text)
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

  if p_status = 'paused' then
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

create function public.host_new_game()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz;
begin
  if not public.is_host() then raise exception 'host only'; end if;

  perform 1 from public.throne where id = 1 for update;
  v_now := clock_timestamp();
  update public.throne set status = 'lobby', game_started_at = v_now, updated_at = v_now,
    round_no = 1, gold_wins = 0, indigo_wins = 0, law = public.next_law(law, 1),
    round_started_at = v_now, round_ends_at = v_now, round_clock_seconds = round_seconds,
    crowned_at = v_now, paused_at = null, paused_remaining_ms = null,
    champion_label = 'Nobody', champion_score = 0, champion_joke = null,
    champion_image_url = null, champion_player = null, champion_name = null,
    champion_house = null, defences = 0
  where id = 1;
end;
$$;

create function public.host_next_round()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_host() then raise exception 'host only'; end if;

  update public.throne set round_ends_at = clock_timestamp()
  where id = 1 and status = 'live';
  if found then
    perform public.advance_round();
  end if;
end;
$$;

create function public.host_settings(p_round_seconds smallint, p_jesters boolean, p_voice boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_host() then raise exception 'host only'; end if;

  update public.throne set round_seconds = p_round_seconds,
    jesters_enabled = p_jesters, voice_enabled = p_voice, updated_at = clock_timestamp()
  where id = 1;
end;
$$;

create function public.host_hide_challenge(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_host() then raise exception 'host only'; end if;

  update public.challenges set hidden = true where id = p_id;
  update public.court_events set hidden = true where challenge_id = p_id;
end;
$$;

create function public.host_rename_player(p_player uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_host() then raise exception 'host only'; end if;

  p_name := regexp_replace(p_name, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if p_name is null or char_length(p_name) not between 2 and 24 then
    raise exception 'invalid name';
  end if;

  perform 1 from public.throne where id = 1 for update;
  update public.players set name = p_name where id = p_player;
  update public.challenges set name = p_name where player = p_player;
  update public.throne set champion_name = p_name, updated_at = clock_timestamp()
  where id = 1 and champion_player = p_player;
end;
$$;

create function public.host_kick_player(p_player uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_host() then raise exception 'host only'; end if;

  perform 1 from public.throne where id = 1 for update;
  update public.players set banned = true where id = p_player;
end;
$$;

revoke all on function public.host_set_status(text), public.host_new_game(), public.host_next_round(),
  public.host_settings(smallint, boolean, boolean), public.host_hide_challenge(bigint),
  public.host_rename_player(uuid, text), public.host_kick_player(uuid)
  from public, anon, service_role;

grant execute on function public.host_set_status(text), public.host_new_game(), public.host_next_round(),
  public.host_settings(smallint, boolean, boolean), public.host_hide_challenge(bigint),
  public.host_rename_player(uuid, text), public.host_kick_player(uuid)
  to authenticated;

create or replace view public.hall_of_fame
with (security_invoker = true) as
select
  (array_agg(c.name order by c.created_at desc))[1] as name,
  (array_agg(c.house order by c.created_at desc))[1] as house,
  count(*) filter (where c.crowned)::integer as crowns,
  max(c.score)::integer as best_score,
  (array_agg(c.label order by c.score desc, c.created_at desc))[1] as best_label,
  count(*)::integer as tries
from public.challenges as c
where c.created_at >= (select game_started_at from public.throne where id = 1)
  and not c.hidden
  and nullif(btrim(c.name), '') is not null
  and c.player <> 'aadd5d5f-be71-4c10-ba47-838ac9496739'
group by c.player
order by crowns desc, best_score desc;

grant select on public.hall_of_fame to anon, authenticated;

commit;
