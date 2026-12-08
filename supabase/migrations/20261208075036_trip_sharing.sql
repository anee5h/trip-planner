-- KAI-390. Shares are immutable, unlisted snapshots. Existing trips stay private.
create schema if not exists trip_sharing_private;
revoke all on schema trip_sharing_private from public;
grant usage on schema trip_sharing_private to anon, authenticated;

create table if not exists public.trip_shares (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  token uuid unique not null default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  stops jsonb not null check (jsonb_typeof(stops) = 'array' and pg_column_size(stops) <= 24000)
);
alter table public.trip_shares enable row level security;
revoke all on public.trip_shares from public, anon, authenticated;
grant select, delete on public.trip_shares to authenticated;
grant insert (trip_id, title, stops) on public.trip_shares to authenticated;

drop policy if exists trip_share_owner_read on public.trip_shares;
create policy trip_share_owner_read on public.trip_shares for select to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));
drop policy if exists trip_share_owner_insert on public.trip_shares;
create policy trip_share_owner_insert on public.trip_shares for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));
drop policy if exists trip_share_owner_delete on public.trip_shares;
create policy trip_share_owner_delete on public.trip_shares for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));

create or replace function trip_sharing_private.read_shared_trip(share_token uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'title', s.title,
    'stops', coalesce((
      select jsonb_agg(
        jsonb_build_object('destinationId', stop->>'destinationId', 'name', left(stop->>'name', 160))
        order by position
      )
      from jsonb_array_elements(s.stops) with ordinality as item(stop, position)
      where position <= 50
        and (stop->>'destinationId') ~ '^[a-z0-9][a-z0-9-]{0,119}$'
        and length(trim(stop->>'name')) > 0
    ), '[]'::jsonb)
  )
  from public.trip_shares s
  where s.token = share_token;
$$;
revoke all on function trip_sharing_private.read_shared_trip(uuid) from public;
grant execute on function trip_sharing_private.read_shared_trip(uuid) to anon, authenticated;

create or replace function public.read_shared_trip(share_token uuid)
returns jsonb
language sql stable security invoker set search_path = ''
as $$ select trip_sharing_private.read_shared_trip(share_token); $$;
revoke all on function public.read_shared_trip(uuid) from public;
grant execute on function public.read_shared_trip(uuid) to anon, authenticated;
