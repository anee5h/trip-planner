# Trip sharing release (KAI-390 and KAI-391)

An owner can create an unlisted snapshot, share it through LINE, WhatsApp, X or the
clipboard, and revoke it. The snapshot captures the title and ordered catalogue
stops. The public page excludes private notes, dates, origin, and custom stops.
Creating a link does not publish future trip edits. Revoke and create a fresh
link to share a revised snapshot.

Guests can copy a trip into a draft stored in their browser tab. Signed-in
recipients copy into My Trips. The share preview uses the first destination's
catalogue photo when available, with localized branding as a fallback.

## Rollout

Apply the additive `trip_sharing` Supabase migration before publishing the
Pages build. This migration creates an empty table, grants owner-only access
through RLS and exposes a single exact-token read RPC. It changes no existing
trip rows. Preview metadata reads through the existing `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` Pages bindings.

After deployment, publish a disposable trip, open its link in a signed-out
browser, inspect the LINE preview, copy the trip, then revoke the original link
and confirm it responds with 404. Check GA4 DebugView for consented share
events and confirm the public link token is absent from analytics fields.

If the feature needs to be disabled, roll back the Pages build. Revoke execute
on `public.read_shared_trip(uuid)` from `anon` and `authenticated` to disable
public lookups while preserving snapshots for recovery.
