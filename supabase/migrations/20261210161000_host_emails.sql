-- Pre-approved host emails. Filled directly in the database, never in this public repo.
-- A magic-link session proves the email, so a non-anonymous user with a listed, confirmed email is a host.
create table public.host_emails (
  email text primary key check (email = lower(email))
);
alter table public.host_emails enable row level security;
revoke all on table public.host_emails from public, anon, authenticated;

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
      or exists (
        select 1
        from auth.users as u
        join public.host_emails as h on h.email = lower(u.email)
        where u.id = auth.uid() and u.email_confirmed_at is not null
      )
    );
$$;
