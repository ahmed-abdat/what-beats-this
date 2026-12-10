-- P1 from the host-controls auth review (2026-12-10).
-- A listed email only makes a host when this session came from an email link.
-- Stops a password account pre-registered on a host's email from inheriting the role.
create or replace function public.is_host()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.jwt() ->> 'is_anonymous') is distinct from 'true'
    and (
      exists (select 1 from public.hosts where user_id = auth.uid())
      or (
        exists (
          select 1
          from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as a
          where a ->> 'method' in ('otp', 'magiclink')
        )
        and exists (
          select 1
          from auth.users as u
          join public.host_emails as h on h.email = lower(u.email)
          where u.id = auth.uid() and u.email_confirmed_at is not null
        )
      )
    );
$$;

