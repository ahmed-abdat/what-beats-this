begin;

create table public.jester_library (
  law text not null,
  label text not null,
  score smallint not null check (score between 0 and 100),
  joke text not null,
  primary key (law, label)
);

alter table public.jester_library enable row level security;
create policy "anyone reads jester entries" on public.jester_library
  for select to anon, authenticated using (true);
revoke all on table public.jester_library from public, anon, authenticated;
grant select on table public.jester_library to anon, authenticated;

insert into public.jester_library (law, label, score, joke) values
  ('SOFTER', 'Burlap sash', 20, 'The court recommends wearing it over armour.'),
  ('SOFTER', 'Felt hat', 32, 'Soft enough to sit on. The duke has confirmed.'),
  ('SOFTER', 'Lambswool mitten', 46, 'The left hand receives the royal endorsement.'),
  ('SOFTER', 'Velvet cushion', 60, 'At last, a cushion worthy of the royal hesitation.'),
  ('SOFTER', 'Down pillow', 74, 'The court will deliberate horizontally.'),
  ('SOFTER', 'Chinchilla blanket', 88, 'Permission granted to postpone all hard decisions.'),
  ('SHINIER', 'Pewter spoon', 21, 'The royal reflection has filed a complaint.'),
  ('SHINIER', 'Waxed apple', 34, 'An apple of polished character and uncertain intentions.'),
  ('SHINIER', 'Polished brass button', 48, 'One button. The rest of the uniform may appeal.'),
  ('SHINIER', 'Silver goblet', 62, 'The treasury requests it back before supper.'),
  ('SHINIER', 'Gilded mirror', 76, 'The monarch has examined the evidence at length.'),
  ('SHINIER', 'Polished ruby', 90, 'Kindly stop dazzling the witnesses.'),
  ('ROUNDER', 'Lumpy turnip', 22, 'The round table objects to this usage.'),
  ('ROUNDER', 'Squashed orange', 35, 'Round in most jurisdictions.'),
  ('ROUNDER', 'Wooden bead', 49, 'A well-rounded witness with a hole in its testimony.'),
  ('ROUNDER', 'Marble', 63, 'Please refrain from rolling away during sentencing.'),
  ('ROUNDER', 'Crystal ball', 77, 'The court foresees a favourable ruling.'),
  ('ROUNDER', 'Ball bearing', 89, 'Impeccably round. No corners were called to testify.'),
  ('MORE COLORFUL', 'Yellow ribbon', 23, 'One colour has arrived. We await the others.'),
  ('MORE COLORFUL', 'Striped sock', 36, 'The other sock has declined to appear.'),
  ('MORE COLORFUL', 'Painted tiles', 50, 'The royal bath has issued a statement of support.'),
  ('MORE COLORFUL', 'Ribbon rosette', 64, 'An award for wearing all the awards at once.'),
  ('MORE COLORFUL', 'Stained glass panel', 78, 'The court compliments the window on its wardrobe.'),
  ('MORE COLORFUL', 'Jester patchwork coat', 90, 'Your wardrobe has exceeded its allotted number of colours.'),
  ('SMALLER', 'Teacup', 20, 'The royal tea budget approves this economy.'),
  ('SMALLER', 'Thimble', 33, 'A hat for a finger of some distinction.'),
  ('SMALLER', 'Pearl earring', 47, 'The court will hold it over a tray.'),
  ('SMALLER', 'Pinhead', 61, 'We have prepared an appropriately brief ruling.'),
  ('SMALLER', 'Grain of salt', 75, 'The court takes your testimony with exactly this much salt.'),
  ('SMALLER', 'Speck of dust', 88, 'The bailiff will refrain from breathing.'),
  ('STRANGER', 'Mismatched gloves', 24, 'Unusual. Both witnesses claim to be the left hand.'),
  ('STRANGER', 'Portrait of a spoon', 37, 'The likeness is striking. The sitter remains unmoved.'),
  ('STRANGER', 'Teapot with two spouts', 51, 'The court recommends standing between the guests.'),
  ('STRANGER', 'Taxidermied turnip', 65, 'A dignified memorial to a difficult vegetable.'),
  ('STRANGER', 'Pocket-sized doorbell', 79, 'The court refuses admission to your trousers.'),
  ('STRANGER', 'Hourglass filled with gravy', 90, 'The court observes that dinner is running slowly.');

-- A credential-free identity satisfies the players foreign key.
insert into auth.users (id) values ('aadd5d5f-be71-4c10-ba47-838ac9496739');
insert into public.players (id, name, house)
values ('aadd5d5f-be71-4c10-ba47-838ac9496739', 'The Jester', 'indigo');

create or replace function public.advance_round()
returns public.throne
language plpgsql
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
  v_now timestamptz;
  v_round_start timestamptz;
  v_worst public.challenges%rowtype;
  v_close public.challenges%rowtype;
begin
  select * into v_throne from public.throne where id = 1 for update;
  v_now := clock_timestamp();
  if v_now < v_throne.round_ends_at then
    return v_throne;
  end if;

  -- Archive a Jester-held throne without a house win or decree rights.
  if v_throne.champion_player = 'aadd5d5f-be71-4c10-ba47-838ac9496739'::uuid then
    v_throne.champion_house := null;
    v_throne.champion_name := null;
  end if;

  -- Challenges recorded before round numbers were added only have a timestamp.
  select coalesce(
    (select ended_at from public.rounds where round_no = v_throne.round_no - 1),
    v_throne.round_ends_at - interval '45 seconds'
  ) into v_round_start;

  select c.* into v_worst
  from public.challenges as c
  where c.round_no = v_throne.round_no
    or (c.round_no is null and c.created_at >= v_round_start and c.created_at < v_now)
  order by c.score, c.id
  limit 1;

  select c.* into v_close
  from public.challenges as c
  where c.round_no = v_throne.round_no and not c.crowned and c.needed > c.score
  order by c.needed - c.score, c.id
  limit 1;

  insert into public.rounds (round_no, law, winner_house, winner_name, winner_label,
    winner_score, winner_image_url, ended_at, worst_label, worst_score, worst_name,
    worst_joke, close_label, close_name, close_margin)
  values (v_throne.round_no, v_throne.law, v_throne.champion_house, v_throne.champion_name,
    case when v_throne.champion_house is not null then v_throne.champion_label end,
    case when v_throne.champion_house is not null then v_throne.champion_score end,
    v_throne.champion_image_url, v_now, v_worst.label, v_worst.score, v_worst.name,
    v_worst.joke, v_close.label, v_close.name, v_close.needed - v_close.score);

  update public.throne set
    round_no = v_throne.round_no + 1,
    law = public.next_law(v_throne.law, v_throne.round_no + 1),
    champion_label = 'Nobody',
    champion_score = 0,
    champion_joke = null,
    champion_image_url = null,
    champion_player = null,
    champion_name = null,
    champion_house = null,
    crowned_at = v_now,
    defences = 0,
    gold_wins = v_throne.gold_wins + case when v_throne.champion_house = 'gold' then 1 else 0 end,
    indigo_wins = v_throne.indigo_wins + case when v_throne.champion_house = 'indigo' then 1 else 0 end,
    round_ends_at = v_now + interval '45 seconds',
    updated_at = v_now
  where id = 1
  returning * into v_throne;

  return v_throne;
end;
$$;

create function public.jester_move()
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
  if not found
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

  return json_build_object('moved', true, 'label', v_entry.label, 'score', v_score);
end;
$$;

revoke all on function public.jester_move() from public, anon, authenticated;
grant execute on function public.jester_move() to anon, authenticated;

commit;
