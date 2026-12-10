create table public.judge_attempts (
  id bigint generated always as identity primary key,
  player uuid not null,
  created_at timestamptz not null default now()
);

create index judge_attempts_player_created_at_idx
  on public.judge_attempts (player, created_at desc);

alter table public.judge_attempts enable row level security;
revoke all on table public.judge_attempts from public, anon, authenticated;
revoke all on sequence public.judge_attempts_id_seq from public, anon, authenticated;

create function public.claim_judge_attempt(p_player uuid)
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
    where player = p_player and created_at > v_now - interval '5 seconds'
  ) or (
    select count(*) from public.judge_attempts
    where player = p_player and created_at > v_now - interval '1 hour'
  ) > 30 then
    return false;
  end if;

  insert into public.judge_attempts (player, created_at)
  values (p_player, v_now);

  return true;
end;
$$;

revoke all on function public.claim_judge_attempt(uuid) from public, anon, authenticated;
grant execute on function public.claim_judge_attempt(uuid) to service_role;
