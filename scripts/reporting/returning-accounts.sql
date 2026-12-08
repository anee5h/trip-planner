-- Edit these inputs only in a private copy or the Supabase SQL editor.
with settings as (
  select coalesce(null::date, (now() at time zone 'Asia/Tokyo')::date) as checkpoint,
         array[]::uuid[] as test_account_ids
),
excluded_accounts as (
  select unnest(test_account_ids) as user_id from settings
),
accounts as (
  select u.id, u.created_at, u.email_confirmed_at, u.last_sign_in_at, s.checkpoint,
         case u.raw_app_meta_data->>'provider'
           when 'email' then 'email'
           when 'google' then 'google'
           when 'line' then 'line'
           when 'custom:line' then 'line'
           when 'twitter' then 'twitter'
           when 'x' then 'x'
           when 'apple' then 'apple'
           else 'unknown'
         end as signup_source
  from auth.users u
  cross join settings s
  where not coalesce(u.is_anonymous, false)
    and not exists (select 1 from excluded_accounts e where e.user_id = u.id)
    and u.created_at < ((s.checkpoint + 1)::timestamp at time zone 'Asia/Tokyo')
),
sign_ins as (
  select a.id, l.created_at as signed_in_at
  from auth.audit_log_entries l
  join accounts a on l.payload->>'actor_id' = a.id::text
  where (
      l.payload->>'action' = 'login'
      or (
        -- OAuth and magic-link initial sessions are logged as user_signedup.
        -- Guard against unconfirmed email+password signups that never signed in.
        l.payload->>'action' = 'user_signedup'
        and a.last_sign_in_at is not null
        and (
          a.signup_source <> 'email'
          or (
            a.email_confirmed_at is not null
            and l.created_at >= a.email_confirmed_at - interval '1 minute'
          )
        )
      )
    )
    and l.created_at >= a.created_at
    and l.created_at < ((a.checkpoint + 1)::timestamp at time zone 'Asia/Tokyo')
  union all
  -- Preserve the initial authenticated email confirmation timestamp even after
  -- later logins overwrite auth.users.last_sign_in_at.
  select id, email_confirmed_at
  from accounts
  where signup_source = 'email'
    and last_sign_in_at is not null
    and email_confirmed_at >= created_at
    and email_confirmed_at < ((checkpoint + 1)::timestamp at time zone 'Asia/Tokyo')
  union all
  select id, last_sign_in_at
  from accounts
  where last_sign_in_at >= created_at
    and last_sign_in_at < ((checkpoint + 1)::timestamp at time zone 'Asia/Tokyo')
),
first_sign_ins as (
  select id, min(signed_in_at) as first_sign_in
  from sign_ins
  group by id
),
first_returns as (
  -- At least 24 elapsed hours also guarantees a different JST calendar day.
  select s.id, min(s.signed_in_at) as first_return
  from sign_ins s
  join first_sign_ins f on f.id = s.id
  where s.signed_in_at >= f.first_sign_in + interval '24 hours'
  group by s.id
),
measures as (
  select a.signup_source,
         date_trunc('week', a.created_at at time zone 'Asia/Tokyo')::date as signup_week,
         date_trunc('week', r.first_return at time zone 'Asia/Tokyo')::date as return_week,
         (a.created_at at time zone 'Asia/Tokyo')::date < a.checkpoint
           and r.first_return is not null as returned,
         f.first_sign_in is null as no_activity
  from accounts a
  left join first_sign_ins f on f.id = a.id
  left join first_returns r on r.id = a.id
),
report as (
  select case when grouping(signup_source) = 1 then 'total' else 'signup_source' end as breakdown,
         signup_source, null::date as week_start_jst, count(*) as accounts_created,
         count(*) filter (where returned) as returning_accounts,
         count(*) filter (where no_activity) as accounts_without_activity
  from measures
  group by grouping sets ((), (signup_source))
  union all
  select 'signup_week', signup_source, signup_week, count(*), null,
         count(*) filter (where no_activity)
  from measures
  group by signup_source, signup_week
  union all
  select 'first_return_week', signup_source, return_week, null, count(*), null
  from measures
  where returned
  group by signup_source, return_week
)
select breakdown, signup_source, week_start_jst, accounts_created,
       returning_accounts, accounts_without_activity
from report
order by case breakdown
           when 'total' then 0
           when 'signup_source' then 1
           when 'signup_week' then 2
           else 3
         end, week_start_jst, signup_source;
