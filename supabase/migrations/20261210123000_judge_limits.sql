create or replace function public.judge_challenge(
  p_player uuid,
  p_law text,
  p_label text,
  p_score smallint,
  p_joke text,
  p_image_url text
)
returns table (crowned boolean, champion_score smallint, law_changed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_throne public.throne%rowtype;
  v_crowned boolean := false;
  v_law_changed boolean := false;
begin
  select * into v_throne from public.throne where id = 1 for update;

  if exists (
    select 1 from public.challenges
    where player = p_player and created_at > now() - interval '5 seconds'
  ) then
    raise exception 'slow down' using errcode = 'P0001';
  end if;

  -- Law changed while the photo was being judged: score is for the old law, no crown.
  if v_throne.law = p_law and p_score > v_throne.champion_score then
    v_crowned := true;
    update public.throne set
      champion_label = p_label,
      champion_score = p_score,
      champion_joke = p_joke,
      champion_image_url = p_image_url,
      champion_player = p_player,
      defences = 0,
      updated_at = now()
    where id = 1;
  elsif v_throne.law = p_law then
    if v_throne.defences + 1 >= 5 then
      v_law_changed := true;
      update public.throne set
        law = public.next_law(v_throne.law),
        champion_label = 'Nothing yet',
        champion_score = 40,
        champion_joke = 'A new law. The throne is empty. Be quick.',
        champion_image_url = null,
        champion_player = null,
        defences = 0,
        updated_at = now()
      where id = 1;
    else
      update public.throne set defences = defences + 1, updated_at = now() where id = 1;
    end if;
  end if;

  insert into public.challenges (player, law, label, score, joke, crowned)
  values (p_player, p_law, p_label, p_score, p_joke, v_crowned);

  return query select v_crowned, v_throne.champion_score, v_law_changed;
end;
$$;
