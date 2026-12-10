-- A verdict judged under a law that has already rotated belongs to no round, so it cannot take the next round's awards.
create or replace function public.challenges_drop_late_round()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.law is distinct from (select law from public.throne where id = 1) then
    new.round_no := -1; -- -1 = no round: excluded from both award queries (null still matches the legacy time-window fallback)
  end if;
  return new;
end;
$$;

drop trigger if exists challenges_drop_late_round on public.challenges;
create trigger challenges_drop_late_round before insert on public.challenges
  for each row execute function public.challenges_drop_late_round();

revoke all on function public.challenges_drop_late_round() from public, anon, authenticated;
