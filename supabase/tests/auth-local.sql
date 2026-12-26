-- Disposable PGlite only. Stand-ins for GoTrue's read-only session interface.
create schema auth;
create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, banned_until timestamptz, deleted_at timestamptz);
create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz,factor_id uuid);
create table auth.mfa_factors(id uuid primary key,user_id uuid,status text);
create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('request.jwt.claims',true)::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
