-- Run after the migrations with psql -v ON_ERROR_STOP=1 -f supabase/tests/rooms.sql.
begin;

insert into auth.users (id) values
  ('c1000000-0000-4000-8000-000000000001'), -- player A
  ('c1000000-0000-4000-8000-000000000002'), -- player B
  ('c1000000-0000-4000-8000-000000000003'), -- another player in A
  ('c1000000-0000-4000-8000-000000000004'), -- new player and prospective host
  ('c1000000-0000-4000-8000-000000000011'), -- owner A
  ('c1000000-0000-4000-8000-000000000012'), -- owner B
  ('c1000000-0000-4000-8000-000000000013'); -- global host

insert into public.hosts (user_id) values ('c1000000-0000-4000-8000-000000000013');

insert into public.throne (id, status, law, champion_label, champion_score,
  expires_at, photo_cap, player_cap, round_ends_at)
values
  (-11, 'live', 'SOFTER', 'Nobody', 0,
    now() + interval '3 hours', 150, 30, now() + interval '45 seconds'),
  (-12, 'live', 'SHINIER', 'Nobody', 0,
    now() + interval '3 hours', 150, 30, now() + interval '45 seconds');

insert into public.room_secrets (room_id, code, owner) values
  (-11, 'TSTAAA', 'c1000000-0000-4000-8000-000000000011'),
  (-12, 'TSTBBB', 'c1000000-0000-4000-8000-000000000012');

insert into public.players (id, room_id, name, house) values
  ('c1000000-0000-4000-8000-000000000001', -11, 'Blue Mug', 'gold'),
  ('c1000000-0000-4000-8000-000000000002', -12, 'Blue Mug', 'gold'),
  ('c1000000-0000-4000-8000-000000000003', -11, 'Red Mug', 'indigo');

-- Use this rolled-back fixture even if the local database has real usage today.
delete from public.daily_photos where day = (clock_timestamp() at time zone 'UTC')::date;

create function pg_temp.expect_error(statement text, expected text)
returns void language plpgsql as $$
begin
  execute statement;
  raise exception 'Expected "%" but the statement succeeded: %', expected, statement;
exception when raise_exception or insufficient_privilege then
  if sqlerrm <> expected then
    raise;
  end if;
end;
$$;

create function pg_temp.check_spend(room bigint, room_photos integer, daily_count integer, attempts integer)
returns void language plpgsql as $$
begin
  if (select photos_used from public.throne where id = room) is distinct from room_photos
    or coalesce((select photos from public.daily_photos
                 where day = (clock_timestamp() at time zone 'UTC')::date), 0) <> daily_count
    or (select count(*) from public.judge_attempts where room_id = room) <> attempts
  then
    raise exception 'Unexpected spend state in room % (expected %, %, %)', room, room_photos, daily_count, attempts;
  end if;
end;
$$;

savepoint room_code_access;
set local request.jwt.claims = '{"role":"anon"}';
set local role anon;
do $$
begin
  begin
    execute 'select code from public.throne where id = -11';
    raise exception 'Public throne rows must not contain room codes';
  exception when undefined_column or insufficient_privilege then
    null;
  end;
  if public.resolve_room(' tstaaa ') is distinct from -11
    or public.resolve_room('TSTZZZ') is not null
  then
    raise exception 'Only a matching open room code should resolve';
  end if;
end;
$$;
select pg_temp.expect_error('select * from public.room_secrets', 'permission denied for table room_secrets');
reset role;

update public.throne set status = 'ended' where id = -11;
update public.throne set expires_at = now() - interval '1 second' where id = -12;
set local role anon;
do $$
begin
  if public.resolve_room('TSTAAA') is not null or public.resolve_room('TSTBBB') is not null then
    raise exception 'Ended and expired rooms must not resolve';
  end if;
end;
$$;
rollback to savepoint room_code_access;
release savepoint room_code_access;

savepoint room_code_member;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
set local role authenticated;
select pg_temp.expect_error('select * from public.room_secrets', 'permission denied for table room_secrets');
do $$
begin
  if public.room_code(-11) is distinct from 'TSTAAA' or public.room_code(-12) is not null then
    raise exception 'A player must only get the code of their current room';
  end if;
  if (select to_jsonb(t) ? 'owner' from public.throne as t where id = -11) is distinct from false then
    raise exception 'Members must be able to read their throne row without exposing the owner';
  end if;
end;
$$;
rollback to savepoint room_code_member;
release savepoint room_code_member;

savepoint room_code_hosts;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000011","role":"authenticated","is_anonymous":false}';
set local role authenticated;
do $$
begin
  if (select array_agg(code) from public.my_rooms()) is distinct from array['TSTAAA']
    or public.room_code(-11) is distinct from 'TSTAAA' or public.room_code(-12) is not null
  then
    raise exception 'A room owner must only get their own codes';
  end if;
end;
$$;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000013","role":"authenticated","is_anonymous":false}';
do $$
begin
  if (select count(*) from public.my_rooms() where id in (-11, -12)) <> 2 then
    raise exception 'A global host must be able to list both open rooms';
  end if;
end;
$$;
rollback to savepoint room_code_hosts;
release savepoint room_code_hosts;

savepoint room_read_scope;
insert into public.players (id, name, house) values
  ('c1000000-0000-4000-8000-000000000004', 'Public Mug', 'gold');

insert into public.challenges (room_id, player, name, law, label, score, hidden, created_at)
select t.id, p.id, p.name, t.law, 'Room scope fixture', 10, visibility.hidden,
  greatest(clock_timestamp(), t.game_started_at)
from public.throne as t join public.players as p on p.room_id = t.id
cross join (values (false), (true)) as visibility(hidden)
where p.id in ('c1000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-000000000004');

insert into public.court_events (room_id, challenge_id, kind, joke, hidden)
select room_id, id, 'verdict', 'Room scope fixture', hidden
from public.challenges where label = 'Room scope fixture';

insert into public.rounds (room_id, game_started_at, round_no, law, ended_at)
select id, now() - interval '1 day', 1, law, now() from public.throne where id in (1, -12);

create function pg_temp.check_room_reads(room bigint, visible boolean, can_read_hidden boolean)
returns void language plpgsql as $$
begin
  if exists (select 1 from public.throne where id = room) <> visible
    or exists (select 1 from public.players where room_id = room) <> visible
    or exists (select 1 from public.rounds where room_id = room) <> visible
    or exists (select 1 from public.challenges where room_id = room and not hidden) <> visible
    or exists (select 1 from public.court_events where room_id = room and not hidden) <> visible
    or exists (select 1 from public.hall_of_fame where room_id = room) <> visible
    or exists (select 1 from public.challenges where room_id = room and hidden) <> can_read_hidden
    or exists (select 1 from public.court_events where room_id = room and hidden) <> can_read_hidden
  then
    raise exception 'Unexpected room % visibility for % (role %, visible %, hidden %)',
      room, auth.uid(), current_user, visible, can_read_hidden;
  end if;
end;
$$;

set local request.jwt.claims = '{"role":"anon"}';
set local role anon;
select pg_temp.check_room_reads(1, true, false);
select pg_temp.check_room_reads(-12, false, false);

set local role authenticated;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
select pg_temp.check_room_reads(-12, false, false);
select public.join_room('TSTBBB');
select pg_temp.check_room_reads(-12, true, false);

set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000012","role":"authenticated","is_anonymous":false}';
select pg_temp.check_room_reads(-12, true, true);

rollback to savepoint room_read_scope;
release savepoint room_read_scope;

savepoint claim_ok;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
do $$
begin
  if public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11) is not true then
    raise exception 'Expected the first claim to succeed';
  end if;
end;
$$;
reset role;
select pg_temp.check_spend(-11, 1, 1, 1);
rollback to savepoint claim_ok;
release savepoint claim_ok;

savepoint cross_room_rate_limits;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
do $$
begin
  if public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11) is not true then
    raise exception 'Expected the first claim in room A to succeed';
  end if;
end;
$$;
reset role;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
set local role authenticated;
select public.join_room('TSTBBB');
reset role;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
do $$
begin
  if public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -12) is not false then
    raise exception 'The eight-second limit must carry over from room A to room B';
  end if;
end;
$$;
reset role;
update public.judge_attempts set created_at = clock_timestamp() - interval '1 minute'
where player = 'c1000000-0000-4000-8000-000000000001' and room_id = -11;
insert into public.judge_attempts (player, room_id, created_at)
select 'c1000000-0000-4000-8000-000000000001', -11, clock_timestamp() - n * interval '1 minute'
from generate_series(2, 30) as n;
set local role service_role;
do $$
begin
  if public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -12) is not false then
    raise exception 'The 30-per-hour limit must carry over from room A to room B';
  end if;
end;
$$;
reset role;
select pg_temp.check_spend(-12, 0, 1, 0);
rollback to savepoint cross_room_rate_limits;
release savepoint cross_room_rate_limits;

savepoint claim_room_full;
update public.throne set photos_used = 150 where id = -11;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11)$q$, 'room full');
reset role;
select pg_temp.check_spend(-11, 150, 0, 0);
rollback to savepoint claim_room_full;
release savepoint claim_room_full;

savepoint claim_daily_limit;
insert into public.daily_photos values ((clock_timestamp() at time zone 'UTC')::date, 1500);
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11)$q$, 'daily limit');
reset role;
select pg_temp.check_spend(-11, 0, 1500, 0);
rollback to savepoint claim_daily_limit;
release savepoint claim_daily_limit;

savepoint claim_expired;
update public.throne set expires_at = now() - interval '1 second' where id = -11;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11)$q$, 'room expired');
reset role;
select pg_temp.check_spend(-11, 0, 0, 0);
rollback to savepoint claim_expired;
release savepoint claim_expired;

savepoint claim_closed;
update public.throne set status = 'paused' where id = -11;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11)$q$, 'court closed');
reset role;
select pg_temp.check_spend(-11, 0, 0, 0);
rollback to savepoint claim_closed;
release savepoint claim_closed;

savepoint claim_wrong_room;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000002', -11)$q$, 'wrong room');
reset role;
select pg_temp.check_spend(-11, 0, 0, 0);
rollback to savepoint claim_wrong_room;
release savepoint claim_wrong_room;

savepoint claim_banned;
update public.players set banned = true where id = 'c1000000-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11)$q$, 'banned');
reset role;
select pg_temp.check_spend(-11, 0, 0, 0);
rollback to savepoint claim_banned;
release savepoint claim_banned;

savepoint last_room_photo;
update public.throne set photos_used = 149 where id = -11;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
do $$
begin
  if public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11) is not true then
    raise exception 'Expected the last room claim to succeed';
  end if;
end;
$$;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000003', -11)$q$, 'room full');
reset role;
select pg_temp.check_spend(-11, 150, 1, 1);
rollback to savepoint last_room_photo;
release savepoint last_room_photo;

savepoint last_daily_photo;
insert into public.daily_photos values ((clock_timestamp() at time zone 'UTC')::date, 1499);
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
do $$
begin
  if public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11) is not true then
    raise exception 'Expected the last daily claim to succeed';
  end if;
end;
$$;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000002', -12)$q$, 'daily limit');
reset role;
select pg_temp.check_spend(-11, 1, 1500, 1);
select pg_temp.check_spend(-12, 0, 1500, 0);
rollback to savepoint last_daily_photo;
release savepoint last_daily_photo;

savepoint tick_expired;
update public.throne set expires_at = now() - interval '1 second' where id = -11;
set local request.jwt.claims = '{"role":"anon"}';
set local role anon;
select public.tick_round(-11);
reset role;
do $$
begin
  if (select status from public.throne where id = -11) is distinct from 'ended'
    or (select status from public.throne where id = -12) is distinct from 'live'
  then
    raise exception 'Tick must end just the expired room';
  end if;
end;
$$;
rollback to savepoint tick_expired;
release savepoint tick_expired;

savepoint create_anonymous;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000004","role":"authenticated","is_anonymous":true,"amr":[{"method":"otp"}]}';
set local role authenticated;
select pg_temp.expect_error($q$select public.create_room('Anonymous room')$q$, 'magic link required');
rollback to savepoint create_anonymous;
release savepoint create_anonymous;

savepoint create_password;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000004","role":"authenticated","is_anonymous":false,"amr":[{"method":"password"}]}';
set local role authenticated;
select pg_temp.expect_error($q$select public.create_room('Password room')$q$, 'magic link required');
rollback to savepoint create_password;
release savepoint create_password;

savepoint create_second_open_room;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000004","role":"authenticated","is_anonymous":false,"amr":[{"method":"magiclink"}]}';
set local role authenticated;
do $$
declare
  v_created record;
begin
  select * into v_created from public.create_room('First room');
  if v_created.id is null or v_created.code is null
    or v_created.code !~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'
    or public.resolve_room(v_created.code) is distinct from v_created.id
    or not exists (
      select 1 from public.my_rooms()
      where id = v_created.id and code = v_created.code and owner = auth.uid() and title = 'First room'
    )
    or not exists (
      select 1 from public.throne where id = v_created.id and status = 'lobby'
        and player_cap = 30 and photo_cap = 150 and photos_used = 0
        and expires_at = created_at + interval '3 hours'
    )
  then
    raise exception 'Room creation must return the new room and set its caps and expiry';
  end if;
end;
$$;
select pg_temp.expect_error($q$select public.create_room('Second room')$q$, 'open room exists');
do $$
declare
  v_first bigint := (select id from public.my_rooms());
begin
  perform public.host_set_status('ended', v_first);
  perform public.create_room('Replacement room');
  begin
    perform public.host_new_game(v_first);
    raise exception 'Reopening a room alongside its replacement must fail';
  exception when unique_violation then
    null;
  end;
end;
$$;
rollback to savepoint create_second_open_room;
release savepoint create_second_open_room;

savepoint join_at_cap;
update public.throne set player_cap = 1 where id = -12;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
set local role authenticated;
select pg_temp.expect_error($q$select public.join_room('TSTBBB')$q$, 'player cap reached');
do $$
begin
  if (select room_id from public.players where id = auth.uid()) is distinct from -11 then
    raise exception 'Joining a full room must preserve membership in the previous room';
  end if;
end;
$$;
rollback to savepoint join_at_cap;
release savepoint join_at_cap;

savepoint join_moves_player;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
set local role authenticated;
select public.set_my_name('Blue Mug', -11);
do $$
declare
  v_player public.players;
begin
  v_player := public.join_room('tstbbb');
  if v_player.room_id is distinct from -12 or v_player.name is distinct from 'Blue Mug 2'
    or v_player.house is distinct from 'indigo'
    or (select count(*) from public.players where id = auth.uid() and room_id = -12) <> 1
  then
    raise exception 'Joining another room must move the player, keep a unique name and balance houses';
  end if;
end;
$$;
do $$
declare
  v_player public.players := public.join_room('TSTAAA');
begin
  if v_player.room_id is distinct from -11 or v_player.name is distinct from 'Blue Mug 2' then
    raise exception 'Returning to the original room must keep the current name when available';
  end if;
end;
$$;
rollback to savepoint join_moves_player;
release savepoint join_moves_player;

savepoint room_name_lock;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000011","role":"authenticated","is_anonymous":false}';
set local role authenticated;
select public.host_rename_player('c1000000-0000-4000-8000-000000000001', 'Room Host Name', -11);
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
select pg_temp.expect_error($q$select public.set_my_name('Renamed Mug', -11)$q$, 'name locked by host');
do $$
declare
  v_player public.players := public.join_room('TSTBBB');
begin
  if v_player.room_id is distinct from -12 or v_player.name = 'Room Host Name'
    or v_player.name_locked is distinct from false
  then
    raise exception 'Leaving a room-host lock must generate a new name and unlock it';
  end if;
  if v_player.name_locked_room is not null then
    raise exception 'Leaving a room-host lock must clear its room';
  end if;
  if (public.set_my_name('Renamed Mug', -12)).name is distinct from 'Renamed Mug' then
    raise exception 'The player must be able to rename themselves in the destination room';
  end if;
end;
$$;
rollback to savepoint room_name_lock;
release savepoint room_name_lock;

savepoint global_name_lock;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000013","role":"authenticated","is_anonymous":false}';
set local role authenticated;
select public.host_rename_player('c1000000-0000-4000-8000-000000000001', U&' \FF27olden  Bell ', -11);
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
do $$
declare
  v_player public.players := public.join_room('TSTBBB');
begin
  if v_player.room_id is distinct from -12 or v_player.name is distinct from 'Golden Bell'
    or v_player.name_locked is distinct from true or v_player.name_locked_room is not null
  then
    raise exception 'A global host lock must keep the normalized name locked after a move';
  end if;
end;
$$;
select pg_temp.expect_error($q$select public.set_my_name('Renamed Mug', -12)$q$, 'name locked by host');
rollback to savepoint global_name_lock;
release savepoint global_name_lock;

savepoint name_validation;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
set local role authenticated;
select pg_temp.expect_error($q$select public.set_my_name(U&'Blue\200B Mug', -11)$q$, 'invalid name');
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000011","role":"authenticated","is_anonymous":false}';
select pg_temp.expect_error(
  $q$select public.host_rename_player('c1000000-0000-4000-8000-000000000001', U&'Blue\200B Mug', -11)$q$,
  'invalid name'
);
rollback to savepoint name_validation;
release savepoint name_validation;

savepoint room_host_scope;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000011","role":"authenticated","is_anonymous":false}';
set local role authenticated;
select public.host_set_status('paused', -11);
select pg_temp.expect_error($q$select public.host_set_status('paused', -12)$q$, 'host only');
select public.host_kick_player('c1000000-0000-4000-8000-000000000002', -11);
reset role;
do $$
begin
  if (select status from public.throne where id = -11) is distinct from 'paused'
    or (select status from public.throne where id = -12) is distinct from 'live'
    or exists (select 1 from public.room_bans where room_id = -11 and player = 'c1000000-0000-4000-8000-000000000002')
    or (select banned from public.players where id = 'c1000000-0000-4000-8000-000000000002') is distinct from false
  then
    raise exception 'A room host can moderate only its own room and members';
  end if;
end;
$$;
rollback to savepoint room_host_scope;
release savepoint room_host_scope;

savepoint room_kick;
update public.throne set round_no = 2, champion_player = 'c1000000-0000-4000-8000-000000000001'
where id = -11;
insert into public.rounds (room_id, game_started_at, round_no, law, winner_player, ended_at)
select id, game_started_at, 1, law, champion_player, clock_timestamp() from public.throne where id = -11;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000011","role":"authenticated","is_anonymous":false}';
set local role authenticated;
select public.host_kick_player('c1000000-0000-4000-8000-000000000001', -11);
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
select pg_temp.expect_error($q$select 1 from public.room_bans$q$, 'permission denied for table room_bans');
select pg_temp.expect_error($q$select public.join_room('TSTAAA')$q$, 'banned');
select pg_temp.expect_error($q$select public.set_my_name('Renamed Mug', -11)$q$, 'banned');
select pg_temp.expect_error($q$select public.decree_law('SHINIER', -11)$q$, 'banned');
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
select pg_temp.expect_error($q$select public.claim_judge_attempt('c1000000-0000-4000-8000-000000000001', -11)$q$, 'banned');
select pg_temp.expect_error($q$select public.judge_challenge(
  'c1000000-0000-4000-8000-000000000001', 'SOFTER', 'Late verdict', 10::smallint, null, null, p_room => -11
)$q$, 'banned');
reset role;
do $$
begin
  if (select champion_player from public.throne where id = -11) is not null
    or not exists (
      select 1 from public.room_bans where room_id = -11 and player = 'c1000000-0000-4000-8000-000000000001'
    )
    or (select banned from public.players where id = 'c1000000-0000-4000-8000-000000000001') is distinct from false
  then
    raise exception 'A room kick must dethrone the player and record a room ban';
  end if;
end;
$$;
select pg_temp.check_spend(-11, 0, 0, 0);
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
set local role authenticated;
do $$
begin
  if (public.join_court()).room_id is distinct from 1 then
    raise exception 'A player banned in room A must still be able to join the default court';
  end if;
  if (public.join_room('TSTBBB')).room_id is distinct from -12 then
    raise exception 'A player banned in room A must still be able to join room B';
  end if;
end;
$$;
select pg_temp.expect_error($q$select public.join_room('TSTAAA')$q$, 'banned');
rollback to savepoint room_kick;
release savepoint room_kick;

savepoint global_host_scope;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000013","role":"authenticated","is_anonymous":false}';
set local role authenticated;
select public.host_set_status('paused', -12);
do $$
begin
  if (select status from public.throne where id = -12) is distinct from 'paused' then
    raise exception 'A global host can moderate another owner''s room';
  end if;
end;
$$;
rollback to savepoint global_host_scope;
release savepoint global_host_scope;

savepoint global_kick;
update public.players set room_id = 1 where id = 'c1000000-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000013","role":"authenticated","is_anonymous":false}';
set local role authenticated;
select public.host_kick_player('c1000000-0000-4000-8000-000000000001');
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
select pg_temp.expect_error($q$select public.join_court()$q$, 'banned');
select pg_temp.expect_error($q$select public.join_room('TSTAAA')$q$, 'banned');
select pg_temp.expect_error($q$select public.join_room('TSTBBB')$q$, 'banned');
do $$
begin
  if (select banned from public.players where id = auth.uid()) is distinct from true then
    raise exception 'A global host kick in the default court must set the global ban';
  end if;
end;
$$;
rollback to savepoint global_kick;
release savepoint global_kick;

savepoint my_court;

-- A game reset can reuse a round number without archiving the previous reign.
update public.throne set game_started_at = now() - interval '110 seconds', round_no = 2
where id = -11;
insert into public.challenges (room_id, player, law, label, score, crowned, name, round_no, created_at)
values
  (-11, 'c1000000-0000-4000-8000-000000000001', 'SOFTER', 'Abandoned crown', 65,
    true, 'Blue Mug', 2, now() - interval '95 seconds'),
  (-11, 'c1000000-0000-4000-8000-000000000003', 'SOFTER', 'Abandoned successor', 70,
    true, 'Red Mug', 2, now() - interval '90 seconds');

update public.throne set game_started_at = now() - interval '80 seconds',
  round_started_at = now() - interval '45 seconds', round_ends_at = now() + interval '15 seconds',
  champion_player = 'c1000000-0000-4000-8000-000000000001', gold_wins = 2, indigo_wins = 1
where id = -11;
update public.throne set game_started_at = now() - interval '90 seconds', round_clock_seconds = 20,
  gold_wins = 9, indigo_wins = 4
where id = -12;

insert into public.challenges (room_id, player, law, label, score, crowned, name, round_no,
  created_at, hidden, image_url)
values
  (-11, 'c1000000-0000-4000-8000-000000000001', 'SOFTER', 'First crown', 82, true,
    'Blue Mug', 1, now() - interval '70 seconds', false, null),
  (-11, 'c1000000-0000-4000-8000-000000000001', 'SOFTER', 'Hidden crown', 100, true,
    'Blue Mug', 1, now() - interval '65 seconds', true, null),
  (-11, 'c1000000-0000-4000-8000-000000000003', 'SOFTER', 'Red crown', 93, true,
    'Red Mug', 1, now() - interval '55 seconds', false, null),
  (-11, 'c1000000-0000-4000-8000-000000000001', 'SOFTER', 'Live crown', 91, true,
    'Blue Mug', 2, now() - interval '10 seconds', false, 'https://example.test/live.webp'),
  (-12, 'c1000000-0000-4000-8000-000000000001', 'SHINIER', 'Past room crown', 97, true,
    'Blue Mug', 1, now() - interval '83 seconds', false, null);

-- An existing crown with no stored game or clock still matches its archived round.
update public.challenges set game_started_at = null, round_clock_seconds = null
where room_id = -11 and label = 'Red crown';

insert into public.rounds (room_id, game_started_at, round_no, law, winner_player, ended_at)
values
  (-11, now() - interval '80 seconds', 1, 'SOFTER', 'c1000000-0000-4000-8000-000000000003',
    now() - interval '45 seconds'),
  (-12, now() - interval '90 seconds', 1, 'SHINIER', 'c1000000-0000-4000-8000-000000000001',
    now() - interval '20 seconds');

set local role authenticated;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}';
do $$
declare
  v_court jsonb := public.my_court(-11);
  v_expected jsonb := '{
    "name":"Blue Mug","house":"gold",
    "game":{"entries":2,"crowns":2,"rounds_won":0,"seconds_on_throne":25,
      "best":{"score":91,"label":"Live crown","image_url":"https://example.test/live.webp"},"rank":1,"players":2},
    "all_time":{"entries":4,"crowns":4,"rounds_won":1,"seconds_on_throne":50,
      "best":{"score":97,"label":"Past room crown","image_url":null}},
    "house_wins":{"gold":2,"indigo":1}
  }';
begin
  if v_court is distinct from v_expected then
    raise exception 'Unexpected My Court for anonymous player A: %', v_court;
  end if;
  if public.my_court(-12) is distinct from
    (v_expected || '{"game":null,"house_wins":{"gold":0,"indigo":0}}'::jsonb)
  then
    raise exception 'An unreadable room must expose only the caller''s all-time stats';
  end if;
end;
$$;

set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000003","role":"authenticated","is_anonymous":true}';
do $$
declare
  v_court jsonb := public.my_court(-11);
  v_stats jsonb := '{"entries":1,"crowns":1,"rounds_won":1,"seconds_on_throne":10,
    "best":{"score":93,"label":"Red crown","image_url":null}}';
begin
  if v_court is distinct from jsonb_build_object('name', 'Red Mug', 'house', 'indigo',
    'game', v_stats || '{"rank":2,"players":2}'::jsonb,
    'all_time', v_stats || '{"entries":2,"crowns":2}'::jsonb,
    'house_wins', '{"gold":2,"indigo":1}'::jsonb)
  then
    raise exception 'My Court mixed player data: %', v_court;
  end if;
end;
$$;

set local request.jwt.claims = '{}';
do $$
begin
  if public.my_court() is not null then
    raise exception 'My Court must return null without a caller ID';
  end if;
end;
$$;
set local role anon;
select pg_temp.expect_error('select public.my_court()', 'permission denied for function my_court');
set local role service_role;
select pg_temp.expect_error('select public.my_court()', 'permission denied for function my_court');

rollback to savepoint my_court;
release savepoint my_court;

savepoint check_overloads;
set local request.jwt.claims = '{}';
do $$
declare
  v_bad text;
begin
  select string_agg(expected.name, ', ' order by expected.name) into v_bad
  from unnest(array[
    'advance_round', 'challenges_drop_late_round', 'claim_judge_attempt', 'create_room',
    'decree_law', 'get_or_join_player', 'host_hide_challenge', 'host_kick_player',
    'host_new_game', 'host_next_round', 'host_rename_player', 'host_set_status',
    'host_settings', 'is_room_host', 'jester_move', 'join_court', 'join_room', 'judge_challenge',
    'my_rooms', 'resolve_room', 'room_code', 'room_player_name', 'rounds_set_winner',
    'set_my_name', 'sync_room_open_status', 'tick_round'
  ]) as expected(name)
  where (
    select count(*) from pg_proc as p join pg_namespace as n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = expected.name
  ) <> 1;
  if v_bad is not null then
    raise exception 'Expected exactly one function per name, check: %', v_bad;
  end if;
end;
$$;
rollback to savepoint check_overloads;
release savepoint check_overloads;

-- A room host cannot rename a player the global host locked (that would downgrade the lock).
savepoint global_lock_guard;
set local request.jwt.claims = '{"role":"service_role"}';
set local role service_role;
update public.players set room_id = -11, name_locked = true, name_locked_room = null
where id = 'c1000000-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000011","role":"authenticated","is_anonymous":false}';
set local role authenticated;
select pg_temp.expect_error($q$select public.host_rename_player('c1000000-0000-4000-8000-000000000001', 'Other Name', -11)$q$, 'name locked by host');
rollback to savepoint global_lock_guard;
release savepoint global_lock_guard;

-- The Jester plays only when no real player has played in the room for 5 minutes.
savepoint jester_idle_only;
reset role;
insert into public.throne (id, status, law, champion_label, champion_score, expires_at,
    round_clock_seconds, round_started_at, round_ends_at, crowned_at, jesters_enabled)
  values (-21, 'live', 'STRANGER', 'Nobody', 0, now() + interval '1 hour',
    45, now() - interval '20 seconds', now() + interval '25 seconds', now() - interval '20 seconds', true);
insert into public.challenges (room_id, player, law, label, score, name, created_at)
values (-21, 'c1000000-0000-4000-8000-000000000001', 'STRANGER', 'Cup', 10, 'Human', now() - interval '2 minutes');
set local request.jwt.claims = '{"role":"anon"}';
set local role anon;
do $$
begin
  if (public.jester_move(-21) ->> 'moved')::boolean then
    raise exception 'The Jester must stay quiet while a real player is active';
  end if;
  perform set_config('role', 'postgres', true);
  update public.challenges set created_at = now() - interval '6 minutes' where room_id = -21;
  perform set_config('role', 'anon', true);
  if not (public.jester_move(-21) ->> 'moved')::boolean then
    raise exception 'The Jester must play once the room has been idle for 5 minutes';
  end if;
end;
$$;
rollback to savepoint jester_idle_only;
release savepoint jester_idle_only;

rollback;
