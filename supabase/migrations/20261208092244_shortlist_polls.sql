begin;

create schema if not exists shortlist_private;
revoke all on schema shortlist_private from public, anon, authenticated;
grant usage on schema shortlist_private to service_role;

create table if not exists shortlist_private.polls (
  token uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  choices text[] not null check (cardinality(choices) between 2 and 3),
  expires_at timestamptz not null default (now() + interval '7 days')
);

create table if not exists shortlist_private.votes (
  poll_token uuid not null references shortlist_private.polls(token) on delete cascade,
  voter uuid not null,
  choice text not null,
  primary key (poll_token, voter)
);

alter table shortlist_private.polls enable row level security;
alter table shortlist_private.votes enable row level security;
grant select, insert on shortlist_private.polls to service_role;
grant select, insert, update on shortlist_private.votes to service_role;

create or replace function public.create_shortlist_poll(poll_owner uuid, poll_choices text[])
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  created_token uuid;
begin
  if poll_owner is null or cardinality(poll_choices) not between 2 and 3 or
    (select count(distinct id) from unnest(poll_choices) as choice(id)
      where id ~ '^[a-z0-9][a-z0-9-]{0,119}$') <> cardinality(poll_choices) then
    raise exception 'invalid poll' using errcode = '22023';
  end if;
  insert into shortlist_private.polls(owner_id, choices)
    values (poll_owner, poll_choices) returning token into created_token;
  return created_token;
end;
$$;

create or replace function public.shortlist_poll_ballot(poll_token uuid, voter_id uuid, picked text default null)
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  options text[];
begin
  select p.choices into options
  from shortlist_private.polls p
  where p.token = poll_token and p.expires_at > now();

  if not found then return null; end if;

  if picked is not null then
    if voter_id is null or not (picked = any(options)) then
      raise exception 'invalid ballot' using errcode = '22023';
    end if;

    insert into shortlist_private.votes as ballot values (poll_token, voter_id, picked)
      on conflict on constraint votes_pkey do update set choice = excluded.choice;
  end if;

  return jsonb_build_object(
    'selected', (select v.choice from shortlist_private.votes v
      where v.poll_token = shortlist_poll_ballot.poll_token and v.voter = voter_id),
    'choices', (select jsonb_agg(jsonb_build_object('id', option.id, 'votes',
      (select count(*) from shortlist_private.votes v
        where v.poll_token = shortlist_poll_ballot.poll_token and v.choice = option.id)
    ) order by option.position) from unnest(options) with ordinality as option(id, position))
  );
end;
$$;

revoke all on function public.create_shortlist_poll(uuid, text[]) from public, anon, authenticated;
revoke all on function public.shortlist_poll_ballot(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.create_shortlist_poll(uuid, text[]) to service_role;
grant execute on function public.shortlist_poll_ballot(uuid, uuid, text) to service_role;

commit;
