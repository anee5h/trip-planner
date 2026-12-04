/**
 * Slack message for the PR review gate (pure, deterministic, no LLM).
 * Block ids, action ids and the button value format are the contract of
 * workers/slack-review-gate (the Worker updates these messages in place).
 */

export const ACTIONS_BLOCK_ID = "review_actions";
export const ACTION_DIFF = "review_diff";
export const ACTION_APPROVE = "review_approve";
export const ACTION_FEEDBACK = "review_feedback";
export const LOOP_ACTIONS_BLOCK_ID = "loop_actions";
export const ACTION_LOOP_HOLD = "loop_hold";

const cut = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/** Removes mention syntax, then escapes the three characters Slack treats as markup. */
export function slackText(input, max = 300) {
  const stripped = String(input ?? "")
    .replace(/<![^>]*>/g, "")
    .replace(/<[@#][^>]*>/g, "")
    .replace(/@(channel|here|everyone)\b/gi, "$1");
  return cut(
    stripped.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
    max,
  );
}

/** First 3 bullets of a "Summary" section in the PR body, or []. */
export function summaryBullets(body) {
  const m = String(body ?? "").match(
    /^#{1,6}[ \t]*summary[ \t]*\r?\n([\s\S]*?)(?=^#{1,6}[ \t]|(?![\s\S]))/im,
  );
  if (!m) return [];
  return m[1]
    .split(/\r?\n/)
    .map((l) => l.match(/^\s*[-*]\s+(.*\S)/)?.[1])
    .filter(Boolean)
    .slice(0, 3);
}

/** "web/ a.ts, b.ts · docs/ c.md" for the first 5 paths, grouped by top-level folder. */
export function groupPaths(paths) {
  const groups = new Map();
  for (const p of paths.slice(0, 5)) {
    const i = p.indexOf("/");
    const key = i === -1 ? "(root)" : `${p.slice(0, i)}/`;
    groups.set(key, [
      ...(groups.get(key) ?? []),
      i === -1 ? p : p.slice(i + 1),
    ]);
  }
  return [...groups].map(([k, v]) => `${k} ${v.join(", ")}`).join(" · ");
}

const buttonValue = (repo, pr) =>
  JSON.stringify({ r: repo, n: pr.number, s: pr.head.sha });

/**
 * input: { repo, pr (REST pull), files (REST files), checks: { passed, skipped },
 * reviewers: [{ name, status: "resolved" | "missing" }], decision }
 */
export function buildMessage({ repo, pr, files, checks, reviewers, decision }) {
  const title = `PR #${pr.number}: ${pr.title}`;
  const header = decision.escalation
    ? `Escalation: reviewers still commenting after ${decision.round} rounds. ${title}`
    : title;
  const summaryLines = [
    `*Author:* ${slackText(pr.user.login, 60)} · \`${slackText(pr.head.ref, 80)}\` → ${slackText(pr.base.ref, 40)}`,
    `*Changes:* ${pr.changed_files} files, +${pr.additions} −${pr.deletions}`,
    `*Files:* ${slackText(groupPaths(files.map((f) => f.filename)), 300)}`,
    `*Checks:* ${checks.passed} passed, ${checks.skipped} skipped`,
    `*Reviewers:* ${reviewers.map((r) => `${slackText(r.name, 30)}: ${r.status}`).join(", ")}`,
  ];
  if (decision.escalation)
    summaryLines.push(`*Open threads:* ${decision.openThreads}`);

  const blocks = [
    { type: "header", text: { type: "plain_text", text: cut(header, 150) } },
    {
      type: "section",
      text: { type: "mrkdwn", text: summaryLines.join("\n") },
    },
  ];
  const bullets = summaryBullets(pr.body);
  if (bullets.length)
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: bullets.map((b) => `• ${slackText(b, 300)}`).join("\n"),
      },
    });
  const url = `https://github.com/${repo}/pull/${pr.number}`;
  blocks.push(
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `<${url}|${repo}#${pr.number}> · \`${pr.head.sha.slice(0, 7)}\``,
        },
      ],
    },
    {
      type: "actions",
      block_id: ACTIONS_BLOCK_ID,
      elements: [
        {
          type: "button",
          action_id: ACTION_DIFF,
          text: { type: "plain_text", text: "View diff" },
          url: `${url}/files`,
        },
        {
          type: "button",
          action_id: ACTION_APPROVE,
          style: "primary",
          text: { type: "plain_text", text: "Approve" },
          value: buttonValue(repo, pr),
          confirm: {
            title: { type: "plain_text", text: "Approve?" },
            text: { type: "plain_text", text: "Approve this commit?" },
            confirm: { type: "plain_text", text: "Approve" },
            deny: { type: "plain_text", text: "Cancel" },
          },
        },
        {
          type: "button",
          action_id: ACTION_FEEDBACK,
          text: { type: "plain_text", text: "Feedback" },
          value: buttonValue(repo, pr),
        },
      ],
    },
  );
  return {
    text: cut(
      `${decision.escalation ? "Escalation: " : ""}${slackText(title, 140)} is ready for your review`,
      200,
    ),
    blocks,
  };
}

/** Replaces an old message so its buttons cannot be clicked on a stale commit. */
export function outdatedMessage(pr, oldSha) {
  const title = `PR #${pr.number}: ${pr.title}`;
  return {
    text: `Outdated: new commits pushed to PR #${pr.number}`,
    blocks: [
      { type: "header", text: { type: "plain_text", text: cut(title, 150) } },
      {
        type: "context",
        block_id: "review_status",
        elements: [
          {
            type: "mrkdwn",
            text: `Outdated: new commits pushed (was \`${String(oldSha).slice(0, 7)}\`)`,
          },
        ],
      },
    ],
  };
}

/**
 * The posted message with only the review_actions block replaced, because a reviewer
 * thread opened after it was posted. Every other block is kept as built.
 */
export function reopenedMessage(msg) {
  return {
    text: msg.text,
    blocks: msg.blocks.map((b) =>
      b.block_id === ACTIONS_BLOCK_ID
        ? {
            type: "context",
            block_id: "review_status",
            elements: [
              {
                type: "mrkdwn",
                text: "Reopened: reviewer thread(s) opened after this message. Waiting for them to be resolved.",
              },
            ],
          }
        : b,
    ),
  };
}

/** One-line FYI for a P2 PR the loop is auto-merging, with a single Hold button (Worker action loop_hold). */
export function buildLoopMessage({ repo, pr }) {
  const text = `Auto-merging #${pr.number} (P2): ${slackText(pr.title, 150)}`;
  return {
    text,
    blocks: [
      { type: "section", text: { type: "mrkdwn", text } },
      {
        type: "actions",
        block_id: LOOP_ACTIONS_BLOCK_ID,
        elements: [
          {
            type: "button",
            action_id: ACTION_LOOP_HOLD,
            text: { type: "plain_text", text: "Hold" },
            value: buttonValue(repo, pr),
          },
        ],
      },
    ],
  };
}
