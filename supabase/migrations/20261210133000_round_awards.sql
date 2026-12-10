begin;

alter table public.rounds
  add column if not exists worst_label text,
  add column if not exists worst_score smallint,
  add column if not exists worst_name text,
  add column if not exists worst_joke text,
  add column if not exists close_label text,
  add column if not exists close_name text,
  add column if not exists close_margin smallint;

alter table public.challenges
  add column if not exists round_no integer,
  add column if not exists needed smallint;

create index if not exists challenges_round_created_at_idx
  on public.challenges (round_no, created_at);

create or replace function public.advance_round()
returns public.throne
language plpgsql
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
  v_now timestamptz;
  v_round_start timestamptz;
  v_worst public.challenges%rowtype;
  v_close public.challenges%rowtype;
begin
  select * into v_throne from public.throne where id = 1 for update;
  v_now := clock_timestamp();
  if v_now < v_throne.round_ends_at then
    return v_throne;
  end if;

  -- Challenges recorded before this migration only have a timestamp.
  select coalesce(
    (select ended_at from public.rounds where round_no = v_throne.round_no - 1),
    v_throne.round_ends_at - interval '45 seconds'
  ) into v_round_start;

  select c.* into v_worst
  from public.challenges as c
  where c.round_no = v_throne.round_no
    or (c.round_no is null and c.created_at >= v_round_start and c.created_at < v_now)
  order by c.score, c.id
  limit 1;

  select c.* into v_close
  from public.challenges as c
  where c.round_no = v_throne.round_no and not c.crowned and c.needed > c.score
  order by c.needed - c.score, c.id
  limit 1;

  insert into public.rounds (round_no, law, winner_house, winner_name, winner_label,
    winner_score, winner_image_url, ended_at, worst_label, worst_score, worst_name,
    worst_joke, close_label, close_name, close_margin)
  values (v_throne.round_no, v_throne.law, v_throne.champion_house, v_throne.champion_name,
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
    round_ends_at = v_now + interval '45 seconds',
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
  p_image_url text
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
  v_now timestamptz;
  v_effective smallint;
  v_needed smallint;
  v_final_score smallint;
  v_crowned boolean := false;
  v_law_changed boolean;
begin
  v_throne := public.advance_round();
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
    image_url, round_no, needed)
  values (p_player, p_law, p_label, v_final_score, p_joke, v_crowned, v_player.name,
    v_player.house, case when v_crowned then p_image_url end, v_throne.round_no, v_needed);

  return query select v_crowned, v_effective, v_law_changed, v_final_score, v_player.name, v_player.house;
end;
$$;

commit;
