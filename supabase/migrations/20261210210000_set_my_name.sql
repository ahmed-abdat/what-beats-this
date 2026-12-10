begin;

alter table public.players add column name_set boolean not null default false;

alter table public.court_events
  drop constraint court_events_kind_check,
  add constraint court_events_kind_check check (kind in ('verdict', 'rejected', 'joined'));

create function public.set_my_name(p_name text)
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
  v_number integer := 1;
  v_suffix text;
begin
  if v_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  -- Match the judge and host lock order, then wait for any in-flight auto-name.
  perform 1 from public.throne where id = 1 for update;
  perform pg_advisory_xact_lock(hashtext('what-beats-this'), hashtext('join_court'));
  select * into v_player from public.players where id = v_id;
  if not found then
    raise exception 'player not found';
  end if;
  if v_player.banned then
    raise exception 'banned';
  end if;

  if p_name ~ U&'[\0001-\001F\007F-\009F]' then
    raise exception 'invalid name';
  end if;
  p_name := regexp_replace(p_name, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if p_name is null or char_length(p_name) not between 2 and 24 then
    raise exception 'invalid name';
  end if;

  v_first_name := not v_player.name_set;
  v_name := p_name;
  while exists (select 1 from public.players where id <> v_id and lower(name) = lower(v_name)) loop
    v_number := v_number + 1;
    v_suffix := ' ' || v_number;
    v_name := rtrim(left(p_name, 24 - char_length(v_suffix))) || v_suffix;
  end loop;

  update public.players set name = v_name, name_set = true where id = v_id
  returning * into v_player;
  update public.challenges set name = v_name where player = v_id;
  update public.throne set champion_name = v_name, updated_at = clock_timestamp()
  where id = 1 and champion_player = v_id;

  if v_first_name then
    insert into public.court_events (kind, name, house, joke)
    values ('joined', v_player.name, v_player.house, '');
  end if;

  return v_player;
end;
$$;

revoke all on function public.set_my_name(text) from public, anon, service_role;
grant execute on function public.set_my_name(text) to authenticated;

commit;
