begin;

-- A room host must not downgrade a lock the global host set (name_locked_room is null).
create or replace function public.host_rename_player(p_player uuid, p_name text, p_room bigint default 1)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_room_host(p_room) then raise exception 'host only'; end if;

  if not public.is_host() and exists (
    select 1 from public.players
    where id = p_player and room_id = p_room and name_locked and name_locked_room is null
  ) then
    raise exception 'name locked by host';
  end if;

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

commit;
