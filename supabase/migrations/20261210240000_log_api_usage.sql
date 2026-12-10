-- Usage rows are written through an RPC (the path the judge already uses for judge_challenge);
-- direct table inserts from the edge functions never landed.
create function public.log_api_usage(
  p_fn text, p_model text, p_input integer default null, p_output integer default null,
  p_chars integer default null, p_player uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.api_usage (fn, model, input_tokens, output_tokens, chars, player)
  values (p_fn, p_model, p_input, p_output, p_chars, p_player);
$$;
revoke all on function public.log_api_usage(text, text, integer, integer, integer, uuid) from public, anon, authenticated;
grant execute on function public.log_api_usage(text, text, integer, integer, integer, uuid) to service_role;
