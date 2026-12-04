import { APPROVAL_LABEL, github, type Pull } from "./github.ts";
import {
  appendContext,
  feedbackModal,
  respondEphemeral,
  retireActions,
  slackCall,
  slackTime,
  verifySlackRequest,
  type Block,
} from "./slack.ts";

export interface Env {
  SLACK_SIGNING_SECRET: string;
  SLACK_BOT_TOKEN: string;
  ALLOWED_SLACK_USER_ID: string;
  GITHUB_TOKEN: string;
  ALLOWED_REPO: string;
  FEEDBACK_PREFIX: string;
}
interface Ctx {
  waitUntil(p: Promise<unknown>): void;
}
interface Target {
  r: string;
  n: number;
  s: string;
}
type Payload = any;

const FOOTER = "\n\n---\n_Posted from Slack review gate._";
const MAX_FEEDBACK = 3000;
const REQUIRED = [
  "SLACK_SIGNING_SECRET",
  "SLACK_BOT_TOKEN",
  "ALLOWED_SLACK_USER_ID",
  "GITHUB_TOKEN",
  "ALLOWED_REPO",
  "FEEDBACK_PREFIX",
] as const;

// Never log secrets, payloads or feedback text: only these fields.
const log = (
  event: string,
  repo: string,
  pr: number,
  outcome: string,
  status?: number,
) => console.log(JSON.stringify({ event, repo, pr, outcome, status }));

const json = (body: unknown) => Response.json(body);
const empty = (status = 200) => new Response(null, { status });
const short = (sha: string) => sha.slice(0, 7);

function parseTarget(raw: unknown, repo: string): Target | null {
  try {
    const t = JSON.parse(String(raw));
    if (
      t.r === repo &&
      Number.isInteger(t.n) &&
      t.n > 0 &&
      /^[0-9a-f]{40}$/.test(t.s)
    )
      return { r: t.r, n: t.n, s: t.s };
  } catch {
    // fall through
  }
  return null;
}

async function approve(env: Env, p: Payload, t: Target) {
  const gh = github(env.GITHUB_TOKEN);
  const blocks: Block[] = p.message?.blocks ?? [];
  const update = (text: string) =>
    slackCall(env.SLACK_BOT_TOKEN, "chat.update", {
      channel: p.channel?.id,
      ts: p.message?.ts,
      text: "Review update",
      blocks: retireActions(blocks, text),
    });
  const say = (text: string) => respondEphemeral(p.response_url, text);

  const pr = await gh.pull(t.r, t.n);
  if (pr.status !== 200) {
    log("approve", t.r, t.n, "pull_unavailable", pr.status);
    return say(`Could not load the PR (GitHub ${pr.status}).`);
  }
  const pull = pr.json;
  if (pull.state !== "open" || pull.draft || pull.head.sha !== t.s) {
    log("approve", t.r, t.n, "outdated");
    await update(
      `Outdated: PR changed since this message (head now ${short(pull.head.sha)}).`,
    );
    return;
  }
  const problem = await gh.gateProblem(t.r, t.n, t.s);
  if (problem) {
    log("approve", t.r, t.n, "gate_failed");
    return say(`Not approved. ${problem}`);
  }

  // Normal path: the PR author is the token owner, so GitHub refuses the approval.
  const me = await gh.me();
  const owner = me.status === 200 ? me.json?.login : undefined;
  if (!owner) {
    log("approve", t.r, t.n, "owner_lookup_failed", me.status);
    return say("Could not verify the GitHub token owner; try again.");
  }
  let selfAuthored = owner.toLowerCase() === pull.user.login.toLowerCase();
  if (!selfAuthored) {
    const rv = await gh.review(t.r, t.n, t.s);
    if (rv.status === 422 && /own pull request/i.test(rv.json?.message ?? "")) {
      selfAuthored = true;
    } else if (rv.status !== 200) {
      log("approve", t.r, t.n, "review_failed", rv.status);
      return say(`Approval failed (GitHub ${rv.status}).`);
    }
  }
  if (selfAuthored) {
    // The label alone does not pin a SHA: a SHA-stamped comment by the token owner is the record.
    const stamp = `Approved from Slack at ${t.s}`;
    const seen = await gh.hasComment(t.r, t.n, stamp, owner);
    if (!seen.ok) {
      log("approve", t.r, t.n, "comment_lookup_failed");
      return say("Could not check earlier approvals on this PR; try again.");
    }
    if (!seen.found) {
      const labelled = pull.labels.some((l) => l.name === "slack-approved");
      if (!labelled) {
        const lab = await gh.addApprovalLabel(t.r, t.n);
        if (lab.status !== 200 && lab.status !== 201) {
          log("approve", t.r, t.n, "label_failed", lab.status);
          return say(
            `Could not record the approval label (GitHub ${lab.status}).`,
          );
        }
      }
      const cm = await gh.comment(
        t.r,
        t.n,
        `${stamp}\n\nApproved from Slack, commit ${short(t.s)} (GitHub does not allow approving your own PR, so this label and SHA-stamped comment record the approval)`,
      );
      if (cm.status !== 201) {
        log("approve", t.r, t.n, "comment_failed", cm.status);
        // Label stays, so a retry only has to post the missing comment.
        return say(
          `Could not record the approval for this commit (GitHub ${cm.status}). Try Approve again.`,
        );
      }
    }
    log("approve", t.r, t.n, "label_fallback");
    await update(
      `Approved by <@${p.user.id}> at ${slackTime()} (commit ${short(t.s)}; recorded as the slack-approved label and a SHA-stamped comment; GitHub blocks self-approval)`,
    );
    return;
  }
  log("approve", t.r, t.n, "approved");
  await update(
    `Approved by <@${p.user.id}> at ${slackTime()} (commit ${short(t.s)})`,
  );
}

/**
 * Loop FYI button: marks the PR needs-human and drops the approval. The loop
 * workflow disables GitHub auto-merge on the label event (the PAT makes the
 * event fire); the Worker itself never touches auto-merge.
 */
async function hold(env: Env, p: Payload, t: Target) {
  const gh = github(env.GITHUB_TOKEN);
  const blocks: Block[] = p.message?.blocks ?? [];
  const update = (text: string) =>
    slackCall(env.SLACK_BOT_TOKEN, "chat.update", {
      channel: p.channel?.id,
      ts: p.message?.ts,
      text: "Review update",
      blocks: retireActions(blocks, text),
    });
  const say = (text: string) => respondEphemeral(p.response_url, text);

  const pr = await gh.pull(t.r, t.n);
  if (pr.status !== 200) {
    log("hold", t.r, t.n, "pull_unavailable", pr.status);
    return say(`Could not load the PR (GitHub ${pr.status}).`);
  }
  if (pr.json.state !== "open" || pr.json.head.sha !== t.s) {
    log("hold", t.r, t.n, "outdated");
    await update("Outdated: PR changed or closed since this message.");
    return;
  }
  const lab = await gh.addLabel(t.r, t.n, "needs-human");
  if (lab.status !== 200 && lab.status !== 201) {
    log("hold", t.r, t.n, "label_failed", lab.status);
    return say(`Could not hold the PR (GitHub ${lab.status}).`);
  }
  const rm = await gh.removeLabel(t.r, t.n, APPROVAL_LABEL);
  if (rm.status !== 200 && rm.status !== 404) {
    log("hold", t.r, t.n, "unlabel_failed", rm.status);
    return say(
      `Held, but could not remove slack-approved (GitHub ${rm.status}).`,
    );
  }
  const cm = await gh.comment(t.r, t.n, `Held from Slack at ${t.s}`);
  log(
    "hold",
    t.r,
    t.n,
    cm.status === 201 ? "held" : "comment_failed",
    cm.status,
  );
  await update(
    `Held by <@${p.user.id}> at ${slackTime()} (commit ${short(t.s)})`,
  );
}

async function sendFeedback(
  env: Env,
  userId: string,
  meta: Target & { channel?: string; ts?: string; b?: Block[] },
  text: string,
) {
  const gh = github(env.GITHUB_TOKEN);
  const dm = (msg: string) =>
    slackCall(env.SLACK_BOT_TOKEN, "chat.postMessage", {
      channel: userId,
      text: `${msg}\n\nYour feedback, so nothing is lost:\n${text}`,
    });

  const pr = await gh.pull(meta.r, meta.n);
  const pull: Pull | null = pr.status === 200 ? pr.json : null;
  if (pull && pull.state !== "open") {
    log("feedback", meta.r, meta.n, "pr_closed");
    await dm(
      `PR #${meta.n} is ${pull.merged ? "merged" : "closed"}; feedback was not posted.`,
    );
    return;
  }
  const stale = pull && pull.head.sha !== meta.s;
  const body =
    `${env.FEEDBACK_PREFIX} ${text}` +
    (stale ? `\n\n(posted against older commit ${short(meta.s)})` : "") +
    FOOTER;
  const res = await gh.comment(meta.r, meta.n, body);
  if (res.status !== 201) {
    log("feedback", meta.r, meta.n, "comment_failed", res.status);
    await dm(
      `Feedback for PR #${meta.n} was not posted (GitHub ${res.status}).`,
    );
    return;
  }
  log("feedback", meta.r, meta.n, "posted");
  const line = `Feedback sent by <@${userId}>: ${text.slice(0, 80)}`;
  // Metadata can't carry large messages; without the blocks, reply in the thread instead.
  // If already approved, the saved blocks would resurrect the retired buttons: reply in the thread.
  const approved = pull?.labels.some((l) => l.name === "slack-approved");
  await (meta.b && meta.channel && meta.ts && !approved
    ? slackCall(env.SLACK_BOT_TOKEN, "chat.update", {
        channel: meta.channel,
        ts: meta.ts,
        text: "Review update",
        blocks: appendContext(meta.b, line),
      })
    : slackCall(env.SLACK_BOT_TOKEN, "chat.postMessage", {
        channel: meta.channel ?? userId,
        thread_ts: meta.ts,
        text: line,
      }));
}

async function handle(env: Env, ctx: Ctx, p: Payload): Promise<Response> {
  const allowed = p.user?.id === env.ALLOWED_SLACK_USER_ID;

  if (p.type === "view_submission") {
    if (!allowed || p.view?.callback_id !== "review_feedback_modal")
      return empty();
    let meta: (Target & { channel?: string; ts?: string; b?: Block[] }) | null =
      null;
    try {
      const raw = JSON.parse(p.view.private_metadata);
      const t = parseTarget(p.view.private_metadata, env.ALLOWED_REPO);
      if (t) meta = { ...t, channel: raw.channel, ts: raw.ts, b: raw.b };
    } catch {
      // meta stays null
    }
    if (!meta) return empty();
    const text = String(p.view.state?.values?.fb?.text?.value ?? "")
      .trim()
      .slice(0, MAX_FEEDBACK);
    if (!text)
      return json({
        response_action: "errors",
        errors: { fb: "Feedback can't be empty." },
      });
    ctx.waitUntil(sendFeedback(env, p.user.id, meta, text));
    return json({ response_action: "clear" });
  }

  if (p.type !== "block_actions") return empty();
  if (!allowed) {
    ctx.waitUntil(respondEphemeral(p.response_url, "Not allowed."));
    return empty();
  }
  const action = p.actions?.[0];
  if (action?.action_id === "review_diff") return empty();
  if (
    action?.action_id !== "review_approve" &&
    action?.action_id !== "review_feedback" &&
    action?.action_id !== "loop_hold"
  )
    return empty();

  const t = parseTarget(action.value, env.ALLOWED_REPO);
  if (!t) {
    ctx.waitUntil(
      respondEphemeral(p.response_url, "Invalid button data; ignored."),
    );
    return empty();
  }
  if (action.action_id === "review_approve") {
    ctx.waitUntil(approve(env, p, t));
    return empty();
  }
  if (action.action_id === "loop_hold") {
    ctx.waitUntil(hold(env, p, t));
    return empty();
  }

  let meta = JSON.stringify({
    ...t,
    channel: p.channel?.id,
    ts: p.message?.ts,
  });
  const withBlocks = JSON.stringify({
    ...JSON.parse(meta),
    b: p.message?.blocks,
  });
  if (p.message?.blocks && withBlocks.length < 2900) meta = withBlocks;
  const res = await slackCall(env.SLACK_BOT_TOKEN, "views.open", {
    trigger_id: p.trigger_id,
    view: feedbackModal(t.n, meta),
  });
  log("feedback_open", t.r, t.n, res.ok ? "opened" : "open_failed");
  if (!res.ok)
    ctx.waitUntil(
      respondEphemeral(p.response_url, "Could not open the feedback form."),
    );
  return empty();
}

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (req.method === "GET" && pathname === "/healthz")
      return new Response("ok");
    if (req.method !== "POST" || pathname !== "/slack/interactions")
      return empty(404);
    if (REQUIRED.some((k) => !env[k])) return empty(500);

    const raw = await req.text();
    if (!(await verifySlackRequest(env.SLACK_SIGNING_SECRET, req.headers, raw)))
      return empty(401);

    let payload: Payload;
    try {
      payload = JSON.parse(new URLSearchParams(raw).get("payload") ?? "");
    } catch {
      return empty(400);
    }
    try {
      return await handle(env, ctx, payload);
    } catch {
      return empty(500);
    }
  },
};
