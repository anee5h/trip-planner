-- KAI-350: read-only database role for the daily production error digest.
--
-- NOT applied automatically. Apply only after review: Supabase dashboard ->
-- SQL Editor -> New query -> run -> Save (or `supabase db push`).
--
-- This file deliberately sets NO password. After applying, set one in the
-- dashboard (Database -> Roles -> error_alerts_reader -> reset password) and
-- store the pooler connection string as the GitHub secret
-- ERROR_ALERTS_DATABASE_URL. The service-role key is never used by the alert
-- workflow.
--
-- Access model:
--   * LOGIN role, NOINHERIT, NOBYPASSRLS, no CREATEDB/CREATEROLE/SUPERUSER.
--   * public.error_events has RLS enabled and no policies (KAI-46/KAI-198), so
--     a bare GRANT would return zero rows. One SELECT-only policy is added for
--     this role alone; anon/authenticated still have no policy.
--   * Column-level SELECT only on non-identifying columns. NOT granted:
--     id, user_id, stack_head.
--   * Role-level defaults force read-only transactions and a short statement
--     timeout, in addition to what the client script sets.
--
-- Rollback / compensation plan (run in this order):
--   drop policy if exists error_events_alerts_reader_select
--     on public.error_events;
--   revoke all on table public.error_events from error_alerts_reader;
--   revoke usage on schema public from error_alerts_reader;
--   drop owned by error_alerts_reader;
--   drop role if exists error_alerts_reader;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'error_alerts_reader') then
    create role error_alerts_reader with
      login noinherit nobypassrls
      nosuperuser nocreatedb nocreaterole noreplication
      connection limit 3;
  else
    alter role error_alerts_reader with
      login noinherit nobypassrls
      nosuperuser nocreatedb nocreaterole noreplication
      connection limit 3;
  end if;
end
$$;

alter role error_alerts_reader set default_transaction_read_only = on;
alter role error_alerts_reader set statement_timeout = '15s';

-- Start from nothing, then grant the minimum.
revoke all on all tables in schema public from error_alerts_reader;
revoke all on schema public from error_alerts_reader;
grant usage on schema public to error_alerts_reader;

grant select (
  created_at,
  message,
  feature,
  route,
  locale,
  app_version,
  commit_sha,
  browser,
  error_name
) on public.error_events to error_alerts_reader;

drop policy if exists error_events_alerts_reader_select on public.error_events;
create policy error_events_alerts_reader_select
  on public.error_events
  for select
  to error_alerts_reader
  using (true);
