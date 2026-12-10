begin;

-- Look up membership without recursing through the players SELECT policy.
create function public.can_read_room(p_room bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_room = 1 then true
    when (select auth.uid()) is null then false
    else exists (
      select 1 from public.players where id = (select auth.uid()) and room_id = p_room
    ) or public.is_room_host(p_room)
  end;
$$;

revoke execute on function public.can_read_room(bigint) from public, anon, authenticated, service_role;
grant execute on function public.can_read_room(bigint) to anon, authenticated;

alter policy "anyone reads the throne" on public.throne
  using (public.can_read_room(id));
alter policy "anyone reads players" on public.players
  using (public.can_read_room(room_id));
alter policy "anyone reads rounds" on public.rounds
  using (public.can_read_room(room_id));

alter policy "anon reads visible challenges" on public.challenges
  using (room_id = 1 and not hidden);
alter policy "users read visible challenges, hosts read all" on public.challenges
  using (public.can_read_room(room_id) and (not hidden or public.is_room_host(room_id)));
alter policy "anon reads visible court events" on public.court_events
  using (room_id = 1 and not hidden);
alter policy "users read visible court events, hosts read all" on public.court_events
  using (public.can_read_room(room_id) and (not hidden or public.is_room_host(room_id)));

-- hall_of_fame already uses security_invoker and inherits these policies.

create or replace function public.get_or_join_player(p_player uuid, p_room bigint default 1)
returns public.players
language plpgsql
set search_path = ''
as $$
declare
  v_player public.players%rowtype;
  v_cap integer;
  v_house text;
  v_name text;
  v_adjectives constant text[] := array[
    'Duke', 'Baroness', 'Royal', 'Grand', 'Noble', 'Dashing', 'Regal', 'Fussy',
    'Gilded', 'Gallant', 'Sleepy', 'Stately', 'Velvet', 'Merry', 'Imperial'
  ];
  v_nouns constant text[] := array[
    'Pickle', 'Teapot', 'Waffle', 'Turnip', 'Pudding', 'Goose', 'Crumpet', 'Muffin',
    'Gherkin', 'Spoon', 'Noodle', 'Dumpling', 'Biscuit', 'Tassel', 'Plum'
  ];
begin
  select player_cap into strict v_cap from public.throne where id = p_room for update;

  -- A new player has no row to lock; concurrent joins to different rooms still serialize.
  perform pg_advisory_xact_lock(hashtext('room_join'), hashtext(p_player::text));
  select * into v_player from public.players where id = p_player for update;
  if v_player.banned or exists (
    select 1 from public.room_bans where room_id = p_room and player = p_player
  ) then
    raise exception 'banned';
  end if;
  if v_player.room_id = p_room then
    return v_player;
  end if;

  if v_cap is not null and (
    select count(*) from public.players where room_id = p_room
  ) >= v_cap then
    raise exception 'player cap reached';
  end if;

  select case
    when count(*) filter (where house = 'gold') <= count(*) filter (where house = 'indigo')
      then 'gold'
    else 'indigo'
  end into v_house
  from public.players where room_id = p_room;

  v_name := coalesce(v_player.name,
    v_adjectives[1 + floor(random() * cardinality(v_adjectives))::integer] || ' ' ||
    v_nouns[1 + floor(random() * cardinality(v_nouns))::integer]);
  v_name := public.room_player_name(v_name, p_player, p_room);

  insert into public.players (id, room_id, name, house)
  values (p_player, p_room, v_name, v_house)
  on conflict (id) do update set
    room_id = excluded.room_id, name = excluded.name, house = excluded.house, name_locked = players.name_locked
  returning * into v_player;
  return v_player;
end;
$$;

commit;
