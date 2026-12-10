begin;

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
    and c.player <> 'aadd5d5f-be71-4c10-ba47-838ac9496739'::uuid
  order by c.score, c.id
  limit 1;

  select c.* into v_close
  from public.challenges as c
  where c.round_no = v_throne.round_no and not c.crowned and c.needed > c.score
    and c.created_at >= v_throne.round_started_at and not c.hidden
    and c.player <> 'aadd5d5f-be71-4c10-ba47-838ac9496739'::uuid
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

create or replace function public.judge_challenge(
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
    elsif p_player <> 'aadd5d5f-be71-4c10-ba47-838ac9496739'::uuid then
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

create table public.api_usage (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  fn text not null,
  model text not null,
  input_tokens integer,
  output_tokens integer,
  chars integer,
  player uuid
);

alter table public.api_usage enable row level security;
revoke all on table public.api_usage from public, anon, authenticated, service_role;
grant select, insert on table public.api_usage to service_role;

commit;
