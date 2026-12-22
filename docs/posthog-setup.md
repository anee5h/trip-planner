# PostHog setup (KAI-400)

Open the Meguruto project in [PostHog EU Cloud](https://eu.posthog.com).
Keep Session Replay, interaction autocapture, heatmaps, and web vitals autocapture disabled.

## Configure deployment

1. Deploy the private Durable Object Worker with the repo's Wrangler version:
   `npx wrangler deploy --config workers/posthog-account/wrangler.jsonc`.
   In Cloudflare Pages, add a **Durable Object** production binding named
   `POSTHOG_ACCOUNT_COORDINATOR` that targets the `PostHogAccount` class in
   `meguruto-posthog-account`. Set up the binding before releasing the PR.
   [Cloudflare Pages binding docs](https://developers.cloudflare.com/pages/functions/bindings/#durable-objects)
2. In Cloudflare Pages production settings, set `POSTHOG_PROJECT_ID` to the numeric PostHog project ID and `POSTHOG_PERSONAL_API_KEY` to a key restricted to that project with the `person:write` scope. The Pages Function and private coordinator use it to queue removal of the person's events during account deletion. Keep this server credential in the platform secret store. See [PostHog API scopes](https://posthog.com/docs/api/scopes).
3. Set `VITE_POSTHOG_PROJECT_TOKEN` to the project's `phc_…` token in the Pages production build environment and in the GitHub Actions repository variables so the source-map build can match production. The browser may see this write-only project token. Enable it after the coordinator binding and deletion credentials are in place.
4. Deploy and test analytics from a clean browser. Search before opting in and verify that there is no PostHog request. Accept analytics, run a search, open a destination, and attempt to save as a guest. Verify the three activation events in PostHog's event activity. Sign up with a test account and check that the identity and `auth_provider` are populated. Withdraw analytics in Settings and repeat the actions to verify capture stops.
5. Sign in to the same test account from two isolated browser profiles. Delete
   the test account in the first profile. Browse a destination in the second
   profile before the session refreshes and verify that its event cannot be
   delivered under the deleted account ID. Verify that the queued PostHog
   deletion finishes.

Visitors who previously accepted GA4 alone see a new consent prompt when PostHog is enabled. An existing decline is respected.

## Create the insights

Create a dashboard named **Meguruto Product Analytics** and save these insights to it once events arrive.

| Insight | Type | Configuration |
| --- | --- | --- |
| Signups by provider | Trends | Count unique people for `signup_completed`, with a breakdown by `auth_provider`. |
| Activation funnel | Funnels | Use `search_performed` → `destination_viewed` → `save_blocked_by_auth` → `signup_started` → `auth_completed` in that order. Under **Aggregating by**, use the SQL expression `properties.journey_id` to follow the same tab across signup, and break down by `auth_outcome` to separate new signups from returning logins. |
| Weekly retention | Retention | Start with `signup_completed`, return on `destination_viewed`, and set the interval to weeks. Filter to identified users if the dashboard includes anonymous traffic. |

`auth_completed` is emitted for every completed authentication, next to
`signup_completed` (new account) or `login_completed` (existing account), with
`auth_outcome` set to `signup` or `login`. Use it for funnels that cross the
sign-in redirect: pre-auth events carry the anonymous tab journey id while
post-auth events carry the account identity, so a person-based funnel drops the
conversion.

The reports cover opted-in visitors. The activation funnel uses a random tab
journey identifier across signup without merging guest identities into
account profiles. Weekly retention uses the verified account ID. Account
deletion queues erasure for this ID after the relay finishes existing
delivery and blocks additional identified events. PostHog finishes the
erasure asynchronously. If the provider is unavailable or the profile is
still being ingested, deletion returns a retryable error and the relay keeps
the account's capture disabled.
