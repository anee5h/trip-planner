# PostHog setup (KAI-400)

Open the Meguruto project in [PostHog EU Cloud](https://eu.posthog.com).
Keep Session Replay, interaction autocapture, heatmaps, and web vitals autocapture disabled.

## Configure deployment

1. In Cloudflare Pages production settings, set `POSTHOG_PROJECT_ID` to the numeric PostHog project ID and `POSTHOG_PERSONAL_API_KEY` to a key restricted to that project with the `person:write` scope. The Pages Function uses it to queue removal of the person's events during account deletion. Keep this server credential in the platform secret store. See [PostHog API scopes](https://posthog.com/docs/api/scopes).
2. Set `VITE_POSTHOG_PROJECT_TOKEN` to the project's `phc_…` token in the Pages production build environment and in the GitHub Actions repository variables so the source-map build can match production. The browser may see this write-only project token. Enable it only after the server deletion credentials are in place.
3. Deploy and test analytics from a clean browser. Search before opting in and verify that there is no PostHog request. Accept analytics, run a search, open a destination, and attempt to save as a guest. Verify the three activation events in PostHog's event activity. Sign up with a test account and check that the identity and `auth_provider` are populated. Withdraw analytics in Settings and repeat the actions to verify capture stops.
4. Delete the test account and verify in PostHog that its deletion finishes. The API queues the deletion asynchronously.

Visitors who previously accepted GA4 alone see a new consent prompt when PostHog is enabled. An existing decline is respected.

## Create the insights

Create a dashboard named **Meguruto Product Analytics** and save these insights to it once events arrive.

| Insight | Type | Configuration |
| --- | --- | --- |
| Signups by provider | Trends | Count unique people for `signup_completed`, with a breakdown by `auth_provider`. |
| Activation funnel | Funnels | Use `search_performed` → `destination_viewed` → `save_blocked_by_auth` → `signup_started` → `signup_completed` in that order. |
| Weekly retention | Retention | Start with `signup_completed`, return on `destination_viewed`, and set the interval to weeks. Filter to identified users if the dashboard includes anonymous traffic. |

The reports cover opted-in visitors. Guest activation events can be associated with signup when the same browser tab completes authentication.
