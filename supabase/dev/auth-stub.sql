-- Development-only stand-in for the parts of Supabase's auth schema that the
-- migrations depend on. Lets the schema be applied to a plain Postgres for type
-- generation and for testing RLS, without running the full Supabase stack.
--
-- This is never applied to a real project: Supabase provides all of it.

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb
);

-- Reads a session variable so tests can act as a chosen user. The real
-- auth.uid() reads the JWT claim.
create or replace function auth.uid() returns uuid
  language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon;
  end if;
end $$;
