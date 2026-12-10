-- Usurper's law: the round winner picks the next round's law in the first 10 seconds.
alter table public.rounds
  add column if not exists winner_player uuid,
  add column if not exists decreed_law text;

-- Record the winning player when a round is archived (the throne still holds the champion then).
create or replace function public.rounds_set_winner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.winner_player is null and new.winner_name is not null then
    select champion_player into new.winner_player from public.throne where id = 1;
  end if;
  return new;
end;
$$;

drop trigger if exists rounds_set_winner on public.rounds;
create trigger rounds_set_winner before insert on public.rounds
  for each row execute function public.rounds_set_winner();

create or replace function public.decree_law(p_law text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_round public.rounds;
  v_throne public.throne;
begin
  if p_law not in ('SOFTER', 'SHINIER', 'ROUNDER', 'MORE COLORFUL', 'SMALLER', 'STRANGER') then
    raise exception 'unknown law';
  end if;
  select * into v_throne from public.throne where id = 1 for update;
  select * into v_round from public.rounds where round_no = v_throne.round_no - 1 for update;
  if v_round.id is null or v_round.winner_player is distinct from auth.uid() then
    raise exception 'only the last winner decrees';
  end if;
  if v_round.decreed_law is not null then
    raise exception 'already decreed';
  end if;
  if v_throne.champion_player is not null or now() > v_throne.round_ends_at - interval '33 seconds' then
    raise exception 'too late';
  end if;
  update public.rounds set decreed_law = p_law where id = v_round.id;
  update public.throne
     set law = p_law, round_ends_at = now() + interval '45 seconds', crowned_at = now()
   where id = 1;
  return p_law;
end;
$$;

revoke all on function public.decree_law(text) from public, anon;
grant execute on function public.decree_law(text) to authenticated;
revoke all on function public.rounds_set_winner() from public, anon, authenticated;
