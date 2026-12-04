# Slack review gate Worker

Standalone Cloudflare Worker (`meguruto-slack-review`) that handles the Approve / Feedback buttons on a PR review message in Slack. Zero runtime dependencies, not part of the app build.

- `POST /slack/interactions`: Slack interactivity endpoint (signature verified). `GET /healthz` returns `ok`. Everything else is 404.
- **Approve**: re-checks the PR (open, not draft, head SHA unchanged, no latest CHANGES_REQUESTED, no failed check runs), then submits an APPROVE review. If GitHub refuses self-approval, adds the `slack-approved` label plus a PR comment instead. The Slack message is updated so the button disappears.
- **Hold** (`loop_hold`, button of the loop's auto-merge FYI message, block `loop_actions`): same allow-listed user, repo and head-sha checks as Approve; adds `needs-human`, removes `slack-approved`, comments `Held from Slack at <sha>` and retires the button. The loop workflow then disables auto-merge. The Worker never touches auto-merge itself.
- **Feedback**: opens a modal and posts the text as a PR comment starting with `@codex `.

## Message layout the Worker expects

The actions block must have `block_id: "review_actions"` with buttons `review_approve`, `review_feedback` and (link button, ignored) `review_diff`. Approve/Feedback `value` is JSON `{"r":"anee5h/trip-planner","n":<pr number>,"s":"<40-char lowercase head sha>"}`. `chat.update` replaces only `review_actions` and keeps all other blocks.

## Deploy (manual, once)

```sh
cd workers/slack-review-gate
npx wrangler login
npx wrangler deploy --config wrangler.toml
npx wrangler secret put SLACK_SIGNING_SECRET --config wrangler.toml
npx wrangler secret put SLACK_BOT_TOKEN --config wrangler.toml
npx wrangler secret put ALLOWED_SLACK_USER_ID --config wrangler.toml
npx wrangler secret put GITHUB_TOKEN --config wrangler.toml
```

Then in the Slack app: Interactivity & Shortcuts, on, Request URL `https://meguruto-slack-review.<your-subdomain>.workers.dev/slack/interactions`. Check `/healthz` in a browser. Missing secrets make the Worker answer 500 with no detail.

`ALLOWED_REPO` and `FEEDBACK_PREFIX` are plain vars in `wrangler.toml`.

Keep `--config wrangler.toml` on every command: the repo root has its own `wrangler.jsonc` (a test config) and without the flag Wrangler can pick that one, failing with "Missing entry-point" or, for `secret put`, targeting the wrong Worker.

## Finding the ids

- Signing secret: Slack app, Basic Information, App Credentials.
- Bot token (`xoxb-...`): OAuth & Permissions, after installing the app. Scopes: `chat:write` (and `chat:write.public` or an invite to the channel). DMs to you use the same token.
- Your Slack user id: profile, three dots, Copy member ID (`U...`).

## GitHub token

Fine-grained PAT for this repo only: Pull requests: read/write, Issues: read/write (comments, labels), Checks: read, Metadata: read. No Contents, no merge or admin permissions are needed or used.

## Rotation

Re-run the matching `npx wrangler secret put <NAME> --config wrangler.toml` (takes effect immediately, no redeploy). Rotate the GitHub PAT before it expires; an expired token shows up as GitHub 401 in Slack replies and Worker logs.

## What it cannot do

- It never merges and never enables auto-merge. Merging after a Slack approval is done by a separate workflow, `.github/workflows/slack-approved-merge.yml`, which only reads the approval record this Worker writes.
- It does not check review threads (the Actions gate does that).
- A `slack-approved` label is not a GitHub approval; it cannot satisfy a required-review branch rule. The label also does not pin a SHA: it stays after new pushes. The record for a commit is the label plus a comment whose first line is exactly `Approved from Slack at <full sha>`, authored by the token owner. Any gate workflow that reads this approval must check the comment author and the current head SHA, never the comment text alone (anyone can post the same text on a public repo).
- The gate re-check fails closed: any check run still running, zero check runs, or more than 1000 reviews/check runs (10 pages) blocks approval.
- It serves one Slack user and one repo; everything else is ignored.
- No de-duplication store: a double click is harmless (label and comment are only added once; a second APPROVE review is idempotent in effect) but not blocked.

## Tests

`npx vitest run workers/slack-review-gate` (also picked up by the root `npm run test:run`). Type check: `npm run typecheck:slack-worker`.
