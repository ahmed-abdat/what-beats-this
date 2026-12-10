begin;

create or replace view public.hall_of_fame
with (security_invoker = true) as
select
  (array_agg(c.name order by c.created_at desc))[1] as name,
  (array_agg(c.house order by c.created_at desc))[1] as house,
  count(*) filter (where c.crowned)::integer as crowns,
  max(c.score)::integer as best_score,
  (array_agg(c.label order by c.score desc, c.created_at desc))[1] as best_label,
  count(*)::integer as tries
from public.challenges as c
where nullif(btrim(c.name), '') is not null
  and c.player <> 'aadd5d5f-be71-4c10-ba47-838ac9496739'
group by c.player
order by crowns desc, best_score desc;

grant select on public.hall_of_fame to anon, authenticated;

commit;
