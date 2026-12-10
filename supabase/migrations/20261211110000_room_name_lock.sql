begin;

-- Existing locks have no setter information and retain their global scope.
alter table public.players add column name_locked_room bigint;

create function public.normalize_player_name(p_name text)
returns text
language plpgsql
set search_path = ''
as $$
begin
  if p_name ~ U&'[\0001-\001F\007F-\009F]' then
    raise exception 'invalid name';
  end if;
  -- Invisible, zero-width and bidi control characters would allow look-alike names.
  if p_name ~ U&'[\00AD\034F\061C\115F\1160\180E\200B-\200F\202A-\202E\2060-\2069\2800\3164\FE00-\FE0F\FEFF\FFA0\+0E0000-\+0E007F]' then
    raise exception 'invalid name';
  end if;
  p_name := normalize(p_name, NFKC);
  p_name := regexp_replace(p_name, '[[:space:]]+', ' ', 'g');
  p_name := regexp_replace(p_name, '^ | $', '', 'g');
  if p_name is null or char_length(p_name) not between 2 and 24 then
    raise exception 'invalid name';
  end if;
  return p_name;
end;
$$;

revoke execute on function public.normalize_player_name(text) from public, anon, authenticated, service_role;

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
  v_reset_name boolean;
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

  v_reset_name := v_player.name_locked and v_player.name_locked_room is not null
    and v_player.name_locked_room <> p_room;
  loop
    v_name := coalesce(case when not v_reset_name then v_player.name end,
      v_adjectives[1 + floor(random() * cardinality(v_adjectives))::integer] || ' ' ||
      v_nouns[1 + floor(random() * cardinality(v_nouns))::integer]);
    v_name := public.room_player_name(v_name, p_player, p_room);
    exit when not v_reset_name or lower(v_name) <> lower(v_player.name);
  end loop;

  insert into public.players (id, room_id, name, house)
  values (p_player, p_room, v_name, v_house)
  on conflict (id) do update set
    room_id = excluded.room_id, name = excluded.name, house = excluded.house,
    name_locked = players.name_locked and not v_reset_name,
    name_locked_room = case when not v_reset_name then players.name_locked_room end
  returning * into v_player;
  return v_player;
end;
$$;

create or replace function public.host_rename_player(p_player uuid, p_name text, p_room bigint default 1)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_room_host(p_room) then raise exception 'host only'; end if;

  p_name := public.normalize_player_name(p_name);

  perform 1 from public.throne where id = p_room for update;
  update public.players set name = public.room_player_name(p_name, p_player, p_room),
    name_set = true, name_locked = true,
    name_locked_room = case when public.is_host() then null else p_room end
  where room_id = p_room and id = p_player
  returning name into p_name;
  if not found then
    return;
  end if;
  update public.challenges set name = p_name where room_id = p_room and player = p_player;
  update public.throne set champion_name = p_name, updated_at = clock_timestamp()
  where id = p_room and champion_player = p_player;
end;
$$;

create or replace function public.set_my_name(p_name text, p_room bigint default 1)
returns public.players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := auth.uid();
  v_player public.players%rowtype;
  v_first_name boolean;
  v_name text;
begin
  if v_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  perform 1 from public.throne where id = p_room for update;
  select * into v_player from public.players where id = v_id for update;
  if v_player.banned or exists (
    select 1 from public.room_bans where room_id = p_room and player = v_id
  ) then
    raise exception 'banned';
  end if;
  if (v_player.room_id = p_room) is not true then
    raise exception 'wrong room';
  end if;
  if v_player.name_locked then
    raise exception 'name locked by host';
  end if;

  p_name := public.normalize_player_name(p_name);

  v_first_name := not v_player.name_set;
  v_name := public.room_player_name(p_name, v_id, p_room);

  update public.players set name = v_name, name_set = true where room_id = p_room and id = v_id
  returning * into v_player;
  update public.challenges set name = v_name where room_id = p_room and player = v_id;
  update public.throne set champion_name = v_name, updated_at = clock_timestamp()
  where id = p_room and champion_player = v_id;

  if v_first_name then
    insert into public.court_events (room_id, kind, name, house, joke)
    values (p_room, 'joined', v_player.name, v_player.house, '');
  end if;

  return v_player;
end;
$$;

commit;
