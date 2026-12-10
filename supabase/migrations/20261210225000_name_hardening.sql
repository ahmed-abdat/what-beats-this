-- Name hardening (commit security review of set_my_name, 2026-12-10):
-- a host rename locks the name; invisible/bidi characters are refused; names are NFKC-normalised
-- with inner whitespace collapsed before the uniqueness check.
alter table public.players add column name_locked boolean not null default false;

create or replace function public.set_my_name(p_name text)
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
  if v_player.name_locked then
    raise exception 'name locked by host';
  end if;

  if p_name ~ U&'[\0001-\001F\007F-\009F]' then
    raise exception 'invalid name';
  end if;
  -- Invisible, zero-width and bidi control characters would allow look-alike names.
  if p_name ~ U&'[\00AD\061C\180E\200B-\200F\202A-\202E\2060-\2069\FEFF]' then
    raise exception 'invalid name';
  end if;
  p_name := normalize(p_name, NFKC);
  p_name := regexp_replace(p_name, '[[:space:]]+', ' ', 'g');
  p_name := regexp_replace(p_name, '^ | $', '', 'g');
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

create or replace function public.host_rename_player(p_player uuid, p_name text)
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
  update public.players set name = p_name, name_set = true, name_locked = true where id = p_player;
  update public.challenges set name = p_name where player = p_player;
  update public.throne set champion_name = p_name, updated_at = clock_timestamp()
  where id = 1 and champion_player = p_player;
end;
$$;
