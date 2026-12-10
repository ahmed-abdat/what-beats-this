-- One throne for everyone. The server decides who is crowned, never the model.

create table public.throne (
  id smallint primary key default 1 check (id = 1),
  law text not null,
  champion_label text not null,
  champion_score smallint not null check (champion_score between 0 and 100),
  champion_joke text,
  champion_image_url text,
  champion_player uuid,
  defences smallint not null default 0,
  updated_at timestamptz not null default now()
);

create table public.challenges (
  id bigint generated always as identity primary key,
  player uuid not null default auth.uid(),
  law text not null,
  label text not null,
  score smallint not null check (score between 0 and 100),
  joke text,
  crowned boolean not null default false,
  created_at timestamptz not null default now()
);

create index challenges_player_idx on public.challenges (player, created_at desc);

alter table public.throne enable row level security;
alter table public.challenges enable row level security;

create policy "anyone reads the throne" on public.throne
  for select to anon, authenticated using (true);

create policy "players read their own challenges" on public.challenges
  for select to authenticated using (player = (select auth.uid()));

-- Laws rotate when a champion survives 5 challengers.
create or replace function public.next_law(p_current text)
returns text
language sql
volatile
set search_path = ''
as $$
  select l from unnest(array[
    'SOFTER', 'HEAVIER', 'OLDER', 'SHINIER', 'ROUNDER',
    'STRANGER', 'MORE USEFUL', 'SMALLER', 'MORE COLORFUL', 'LOUDER'
  ]) as l
  where l <> p_current
  order by random()
  limit 1;
$$;

-- Atomic verdict: record the challenge, crown only if the score beats the champion.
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

revoke execute on function public.judge_challenge(uuid, text, text, smallint, text, text) from public, anon, authenticated;
grant execute on function public.judge_challenge(uuid, text, text, smallint, text, text) to service_role;
revoke execute on function public.next_law(text) from public, anon, authenticated;

-- Live updates for every phone.
alter publication supabase_realtime add table public.throne;

-- Photos: private uploads per player; crowned photos copied to a public bucket by the judge.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('photos', 'photos', false, 2097152, array['image/jpeg', 'image/webp']),
  ('crowned', 'crowned', true, 2097152, array['image/jpeg', 'image/webp']);

create policy "players upload into their own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

insert into public.throne (law, champion_label, champion_score, champion_joke)
values ('SOFTER', 'Nothing yet', 40, 'The throne is empty. Anything soft will do.');
