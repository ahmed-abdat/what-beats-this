begin;

create or replace function public.jester_move(p_room bigint default 1)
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
  select * into v_throne from public.throne where id = p_room for update;
  v_now := clock_timestamp();

  -- The Jester only fills an empty throne; it never takes it from a human.
  if not found
    or v_throne.status <> 'live'
    or v_throne.expires_at <= v_now
    or not v_throne.jesters_enabled
    or v_throne.champion_player is not null
    or v_now < v_throne.round_ends_at - make_interval(secs => v_throne.round_clock_seconds - 15)
    or v_now >= v_throne.round_ends_at - interval '10 seconds'
  then
    return v_no_move;
  end if;

  -- Owner decision 2026-12-10: the Jester only plays when no real player is active in the room
  -- (no human entry in the last 5 minutes).
  if exists (
    select 1 from public.challenges as c
    where c.room_id = p_room and c.player <> v_jester
      and c.created_at > v_now - interval '5 minutes'
  ) then
    return v_no_move;
  end if;

  if exists (select 1 from public.players where id = v_jester and room_id = 1 and banned) or exists (
    select 1 from public.challenges as c
    where c.room_id = p_room and c.round_no = v_throne.round_no and c.player = v_jester
      and c.created_at >= v_throne.round_started_at
  ) or exists (
    select 1 from public.challenges as c
    where c.room_id = p_room and (c.round_no = v_throne.round_no or c.round_no is null)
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
  from public.judge_challenge(v_jester, v_throne.law, v_entry.label, v_entry.score, v_entry.joke, null, p_room => p_room) as verdict;

  -- Show the object's real calibrated score, not the empty-throne cap.
  update public.throne set champion_score = v_entry.score
   where id = p_room and champion_player = v_jester and round_no = v_throne.round_no;
  update public.challenges set score = v_entry.score
   where room_id = p_room and player = v_jester and round_no = v_throne.round_no
     and created_at >= v_throne.round_started_at;
  v_score := v_entry.score;

  return json_build_object('moved', true, 'label', v_entry.label, 'score', v_score);
end;
$$;

commit;
