begin;

create table public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  house text not null check (house in ('gold', 'indigo')),
  created_at timestamptz not null default now()
);

create table public.rounds (
  id bigint generated always as identity primary key,
  round_no integer not null unique,
  law text not null,
  winner_house text check (winner_house in ('gold', 'indigo')),
  winner_name text,
  winner_label text,
  winner_score smallint,
  winner_image_url text,
  ended_at timestamptz not null
);

alter table public.throne
  add column round_no integer not null default 1,
  add column round_ends_at timestamptz not null default (now() + interval '45 seconds'),
  add column crowned_at timestamptz not null default now(),
  add column champion_name text,
  add column champion_house text check (champion_house in ('gold', 'indigo')),
  add column gold_wins integer not null default 0,
  add column indigo_wins integer not null default 0;

update public.throne set
  law = 'SOFTER',
  champion_label = 'Nobody',
  champion_score = 0,
  champion_joke = null,
  champion_image_url = null,
  champion_player = null,
  defences = 0,
  updated_at = now()
where id = 1;

alter table public.challenges
  add column name text,
  add column house text check (house in ('gold', 'indigo')),
  add column image_url text;

alter table public.players enable row level security;
alter table public.rounds enable row level security;

drop policy "players read their own challenges" on public.challenges;
create policy "anyone reads challenges" on public.challenges
  for select to anon, authenticated using (true);
create policy "anyone reads players" on public.players
  for select to anon, authenticated using (true);
create policy "anyone reads rounds" on public.rounds
  for select to anon, authenticated using (true);

revoke all on table public.players, public.rounds, public.challenges from public, anon, authenticated;
revoke insert on table public.challenges from service_role;
grant select on table public.throne, public.players, public.rounds, public.challenges to anon, authenticated;
grant select on table public.throne to service_role;

alter publication supabase_realtime add table public.challenges, public.rounds;

create function public.get_or_join_player(p_player uuid)
returns public.players
language plpgsql
set search_path = ''
as $$
declare
  v_player public.players%rowtype;
  v_house text;
  v_adjectives constant text[] := array[
    'Duke', 'Baroness', 'Royal', 'Grand', 'Noble', 'Dashing', 'Regal', 'Fussy',
    'Gilded', 'Gallant', 'Sleepy', 'Stately', 'Velvet', 'Merry', 'Imperial'
  ];
  v_nouns constant text[] := array[
    'Pickle', 'Teapot', 'Waffle', 'Turnip', 'Pudding', 'Goose', 'Crumpet', 'Muffin',
    'Gherkin', 'Spoon', 'Noodle', 'Dumpling', 'Biscuit', 'Tassel', 'Plum'
  ];
begin
  select * into v_player from public.players where id = p_player;
  if found then
    return v_player;
  end if;

  -- Serialize first-time joins so concurrent players see the latest house totals.
  perform pg_advisory_xact_lock(hashtext('what-beats-this'), hashtext('join_court'));
  select * into v_player from public.players where id = p_player;
  if found then
    return v_player;
  end if;

  select case
    when count(*) filter (where p.house = 'gold') <= count(*) filter (where p.house = 'indigo')
      then 'gold'
    else 'indigo'
  end into v_house
  from public.players as p;

  insert into public.players (id, name, house)
  values (
    p_player,
    v_adjectives[1 + floor(random() * cardinality(v_adjectives))::integer] || ' ' ||
    v_nouns[1 + floor(random() * cardinality(v_nouns))::integer],
    v_house
  )
  returning * into v_player;

  return v_player;
end;
$$;

create function public.join_court()
returns public.players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player uuid := auth.uid();
begin
  if v_player is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  return public.get_or_join_player(v_player);
end;
$$;

drop function public.next_law(text);
create function public.next_law(p_current text, p_round_no integer)
returns text
language sql
volatile
set search_path = ''
as $$
  select case when p_round_no % 3 = 0 then 'STRANGER' else (
    select law from unnest(array['SOFTER', 'SHINIER', 'ROUNDER', 'MORE COLORFUL', 'SMALLER']) as law
    where law <> p_current
    order by random()
    limit 1
  ) end;
$$;

create function public.advance_round()
returns public.throne
language plpgsql
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
  v_now timestamptz;
begin
  select * into v_throne from public.throne where id = 1 for update;
  v_now := clock_timestamp();
  if v_now < v_throne.round_ends_at then
    return v_throne;
  end if;

  insert into public.rounds (round_no, law, winner_house, winner_name, winner_label,
    winner_score, winner_image_url, ended_at)
  values (v_throne.round_no, v_throne.law, v_throne.champion_house, v_throne.champion_name,
    case when v_throne.champion_house is not null then v_throne.champion_label end,
    case when v_throne.champion_house is not null then v_throne.champion_score end,
    v_throne.champion_image_url, v_now);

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

create function public.tick_round()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.advance_round();
end;
$$;

drop function public.judge_challenge(uuid, text, text, smallint, text, text);
create function public.judge_challenge(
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
  v_final_score := least(p_score, 100, v_effective + 25);
  v_law_changed := v_throne.law is distinct from p_law;

  if not v_law_changed then
    if v_throne.champion_player is null or v_final_score >= v_effective + 3 then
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

  insert into public.challenges (player, law, label, score, joke, crowned, name, house, image_url)
  values (p_player, p_law, p_label, v_final_score, p_joke, v_crowned, v_player.name,
    v_player.house, case when v_crowned then p_image_url end);

  return query select v_crowned, v_effective, v_law_changed, v_final_score, v_player.name, v_player.house;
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
begin
  perform pg_advisory_xact_lock(hashtext(p_player::text));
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

revoke execute on function public.get_or_join_player(uuid), public.next_law(text, integer),
  public.advance_round(), public.join_court(), public.tick_round(),
  public.judge_challenge(uuid, text, text, smallint, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.join_court() to authenticated;
grant execute on function public.tick_round() to anon, authenticated, service_role;
grant execute on function public.judge_challenge(uuid, text, text, smallint, text, text) to service_role;

commit;
