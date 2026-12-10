-- Jester v2 (Fable + Codex critique): real everyday objects a player could counter, scores from the judge's anchors,
-- shown uncapped, and the Jester only fills an empty throne.
begin;
delete from public.jester_library;
insert into public.jester_library (law, label, score, joke) values
  ('SOFTER', 'Paperback book', 20, 'Soft only in its opinions'),
  ('SOFTER', 'Denim jacket', 38, 'Comfort, after a long negotiation'),
  ('SOFTER', 'Wool sock', 55, 'The court notes it has been worn'),
  ('SOFTER', 'Bath towel', 65, 'Summoned damp. Testimony accepted'),
  ('SOFTER', 'Fleece blanket', 72, 'The court will reconvene after a nap'),
  ('SHINIER', 'Wooden spoon', 15, 'It gleams only in spirit'),
  ('SHINIER', 'Ceramic mug', 45, 'A modest shine, mostly tea'),
  ('SHINIER', 'Phone screen', 58, 'Fingerprints entered as evidence'),
  ('SHINIER', 'Set of keys', 65, 'They jingle. The court allows it'),
  ('SHINIER', 'Steel spoon', 75, 'The court sees itself, upside down'),
  ('ROUNDER', 'Phone', 15, 'Four corners. All four objected'),
  ('ROUNDER', 'Coffee mug', 50, 'Round, until the handle spoke'),
  ('ROUNDER', 'Bottle cap', 55, 'A circle with ridges and ambition'),
  ('ROUNDER', 'Coin', 62, 'Round from one side only'),
  ('ROUNDER', 'Egg', 68, 'Close. The egg knows what it did'),
  ('MORE COLORFUL', 'White mug', 8, 'One colour, and it is barely trying'),
  ('MORE COLORFUL', 'Blue jeans', 30, 'Blue. The court waited for more'),
  ('MORE COLORFUL', 'Striped sock', 45, 'Two colours taking turns'),
  ('MORE COLORFUL', 'Cereal box', 60, 'Loud before breakfast'),
  ('MORE COLORFUL', 'Toy car', 65, 'Red, fast, and parked on the bench'),
  ('SMALLER', 'Laptop', 25, 'Small for a desk. Large for a pocket'),
  ('SMALLER', 'Coffee mug', 40, 'The court has held smaller grudges'),
  ('SMALLER', 'Lighter', 60, 'Fits the hand, and the motive'),
  ('SMALLER', 'House key', 70, 'Small enough to lose. Often is'),
  ('SMALLER', 'Coin', 72, 'The treasury asks for it back'),
  ('STRANGER', 'Banana', 20, 'A banana. The court has seen one'),
  ('STRANGER', 'Lone sock', 30, 'Its partner declined to appear'),
  ('STRANGER', 'Fork with a bent tine', 42, 'One tine has its own ideas'),
  ('STRANGER', 'Mug holding pens', 48, 'No longer answers to mug'),
  ('STRANGER', 'Rubber duck', 55, 'It stared back. The court blinked');

create or replace function public.jester_move()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jester constant uuid := 'aadd5d5f-be71-4c10-ba47-838ac9496739';
  v_no_move constant json := json_build_object('moved', false, 'label', null, 'score', null);
  v_throne public.throne%rowtype;
  v_entry public.jester_library%rowtype;
  v_now timestamptz;
  v_effective smallint;
  v_score smallint;
begin
  select * into v_throne from public.throne where id = 1 for update;
  v_now := clock_timestamp();

  -- Rounds are 45 seconds long, including when a decree restarts the clock.
  -- The Jester only fills an empty throne; it never takes it from a human.
  if not found
    or v_throne.champion_player is not null
    or v_now < v_throne.round_ends_at - interval '30 seconds'
    or v_now > v_throne.round_ends_at - interval '10 seconds'
  then
    return v_no_move;
  end if;

  if exists (
    select 1 from public.challenges as c
    where c.round_no = v_throne.round_no and c.player = v_jester
  ) or exists (
    select 1 from public.challenges as c
    where (c.round_no = v_throne.round_no or c.round_no is null)
      and c.created_at > v_now - interval '15 seconds'
  ) then
    return v_no_move;
  end if;

  v_effective := greatest(0, v_throne.champion_score - floor(extract(epoch from (v_now - v_throne.crowned_at))));

  select l.* into v_entry
  from public.jester_library as l
  where l.law = v_throne.law and l.score > v_effective
  order by (l.score >= v_effective + 3) desc,
    case when l.score < v_effective + 3 then l.score end,
    random()
  limit 1;

  if not found then
    return v_no_move;
  end if;

  -- The judge applies the score cap and can record a fallback as a defence.
  select verdict.final_score into v_score
  from public.judge_challenge(v_jester, v_throne.law, v_entry.label, v_entry.score, v_entry.joke, null) as verdict;

  -- Show the object's real calibrated score, not the empty-throne cap.
  update public.throne set champion_score = v_entry.score
   where id = 1 and champion_player = v_jester and round_no = v_throne.round_no;
  update public.challenges set score = v_entry.score
   where player = v_jester and round_no = v_throne.round_no;
  v_score := v_entry.score;

  return json_build_object('moved', true, 'label', v_entry.label, 'score', v_score);
end;
$$;

commit;
