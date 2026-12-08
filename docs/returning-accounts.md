# Returning accounts scoreboard (KAI-444)

Run [the SQL report](../scripts/reporting/returning-accounts.sql) from the
Meguruto project's Supabase SQL editor at each checkpoint (Dec 13, 20, 27 and
31 JST). From a trusted terminal with a privileged Postgres connection
already selected, run:

```sh
psql -X -v ON_ERROR_STOP=1 -f scripts/reporting/returning-accounts.sql
```

Set the checkpoint in the query if running after the intended date. Use the
private copy's `test_account_ids` input as the explicit exclusion list. Fill it
with the owner's confirmed test-account UUIDs before recording an official
number. Keep the UUIDs out of the repository and checkpoint notes. With the
default empty list, every non-anonymous account is included.

The total row reports accounts created through the checkpoint, accounts that
qualified as returning by then, and accounts with no recorded sign-in. The
provider breakdown uses the account's Supabase Auth provider. Acquisition
campaigns are unavailable from Auth and should be reported separately from
GA4. Weekly rows (Monday JST) count account creations and first qualifying
returns separately, split by provider. A blank count means that metric does
not apply to that row.

A return requires a recorded sign-in at least 24 hours after the first
recorded sign-in and an account created before the checkpoint's JST date.
The query uses Supabase Auth database audit logs (`login` and authenticated
`user_signedup` events), confirmed email initial sign-ins (`email_confirmed_at`
when `last_sign_in_at` is present), and the current `last_sign_in_at` when it
falls within the checkpoint. It excludes unconfirmed signups and token
refreshes. If database audit logging was disabled, older rows were removed,
or a person returned without signing in again, the report may undercount.
Earlier checkpoint re-runs can change after audit-log expiry or account
deletion. Save the aggregate checkpoint snapshot when it is run.

The query reads existing Auth data and outputs aggregate counts. It creates
no views, tables or functions. Database audit logging can be checked under
Authentication → Configuration → Audit Logs.
