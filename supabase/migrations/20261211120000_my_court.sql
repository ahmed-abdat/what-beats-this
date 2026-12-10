begin;

-- A reset can reuse a round number without archiving the abandoned round.
-- Keep the game and the clock that applied when each new challenge was recorded.
alter table public.challenges
  add column game_started_at timestamptz,
  add column round_clock_seconds smallint;

create or replace function public.challenges_drop_late_round()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
begin
  select * into v_throne from public.throne where id = new.room_id;
  new.game_started_at := v_throne.game_started_at;
  new.round_clock_seconds := v_throne.round_clock_seconds;
  if new.law is distinct from v_throne.law then
    new.round_no := -1;
  end if;
  return new;
end;
$$;

create function public.my_court(p_room bigint default 1)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with caller as (
    select auth.uid() as id
  ), room as (
    select t.* from public.throne as t
    where t.id = p_room and public.can_read_room(t.id)
      and (select id from caller) is not null
  ), my_entries as (
    select c.* from public.challenges as c
    where c.player = (select id from caller) and not c.hidden
  ), my_round_wins as (
    select r.room_id, r.game_started_at from public.rounds as r
    where r.winner_player = (select id from caller)
  ), my_crowns as (
    select * from my_entries where crowned and round_no > 0
  ), crown_rooms as (
    select distinct room_id from my_crowns
  ), games as (
    select t.id as room_id, t.game_started_at
    from public.throne as t join crown_rooms as cr on cr.room_id = t.id
    union
    select r.room_id, r.game_started_at
    from public.rounds as r join crown_rooms as cr using (room_id)
    union
    select room_id, game_started_at from my_crowns where game_started_at is not null
  ), game_windows as (
    select room_id, game_started_at,
      lead(game_started_at, 1, 'infinity'::timestamptz) over (
        partition by room_id order by game_started_at
      ) as next_game_started_at
    from games
  ), reigns as (
    select c.room_id, c.created_at,
      greatest(0, least(
        -- Archived clocks were never stored for legacy challenges. 120s was the maximum.
        coalesce(c.round_clock_seconds, live.round_clock_seconds, 120),
        extract(epoch from (coalesce(successor.created_at, r.ended_at,
          case when live.champion_player = c.player then now() end,
          c.created_at) - c.created_at))
      )) as seconds
    from my_crowns as c
    join game_windows as g on g.room_id = c.room_id
      and g.game_started_at <= c.created_at and c.created_at < g.next_game_started_at
      and (c.game_started_at is null or c.game_started_at = g.game_started_at)
    left join public.rounds as r on r.room_id = c.room_id
      and r.game_started_at = g.game_started_at and r.round_no = c.round_no
    left join public.throne as live on live.id = c.room_id
      and live.game_started_at = g.game_started_at and live.round_no = c.round_no
      and live.status = 'live' and c.created_at >= live.round_started_at
    left join lateral (
      select n.created_at from public.challenges as n
      where n.room_id = c.room_id and n.round_no = c.round_no and n.crowned and not n.hidden
        and (n.created_at, n.id) > (c.created_at, c.id) and n.created_at < g.next_game_started_at
        and (n.game_started_at = g.game_started_at
          or (n.game_started_at is null and n.created_at <= coalesce(r.ended_at, 'infinity'::timestamptz)))
      order by n.created_at, n.id limit 1
    ) as successor on true
    where c.game_started_at is not null or c.created_at <= coalesce(r.ended_at, 'infinity'::timestamptz)
  ), leaderboard as (
    -- Match hall_of_fame membership and sort, retaining the ID to identify the caller.
    select c.player,
      row_number() over (order by count(*) filter (where c.crowned) desc, max(c.score) desc, c.player) as rank,
      count(*) over () as players
    from public.challenges as c join room on room.id = c.room_id
    where c.created_at >= room.game_started_at and not c.hidden
      and nullif(btrim(c.name), '') is not null
      and c.player <> 'aadd5d5f-be71-4c10-ba47-838ac9496739'
    group by c.player
  ), stats as (
    select scope.current_game,
      jsonb_build_object(
        'entries', totals.entries,
        'crowns', totals.crowns,
        'rounds_won', (select count(*) from my_round_wins as r
          where not scope.current_game or (r.room_id = room.id and r.game_started_at = room.game_started_at)),
        'seconds_on_throne', (select floor(coalesce(sum(r.seconds), 0)) from reigns as r
          where not scope.current_game or (r.room_id = room.id and r.created_at >= room.game_started_at)),
        'best', (select jsonb_build_object('score', c.score, 'label', c.label, 'image_url', c.image_url)
          from my_entries as c
          where not scope.current_game or (c.room_id = room.id and c.created_at >= room.game_started_at)
          order by c.score desc, c.created_at desc, c.id desc limit 1)
      ) as value
    from (select false as current_game union all select true from room) as scope
    left join room on true
    cross join lateral (
      select count(*) as entries, count(*) filter (where c.crowned) as crowns
      from my_entries as c
      where not scope.current_game or (c.room_id = room.id and c.created_at >= room.game_started_at)
    ) as totals
  )
  select jsonb_build_object(
    'name', coalesce(p.name, ''),
    'house', p.house,
    'game', (select s.value || jsonb_build_object(
      'rank', (select l.rank from leaderboard as l where l.player = caller.id),
      'players', coalesce((select l.players from leaderboard as l limit 1), 0)
    ) from stats as s where s.current_game),
    'all_time', (select s.value from stats as s where not s.current_game),
    'house_wins', jsonb_build_object('gold', coalesce(room.gold_wins, 0), 'indigo', coalesce(room.indigo_wins, 0))
  )
  from caller
  left join public.players as p on p.id = caller.id
  left join room on true
  where caller.id is not null;
$$;

revoke execute on function public.my_court(bigint) from public, anon, authenticated, service_role;
grant execute on function public.my_court(bigint) to authenticated;

commit;
