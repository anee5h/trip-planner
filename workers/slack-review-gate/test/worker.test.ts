// @vitest-environment node
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src/index.ts";
import { timingSafeEqual, verifySlackRequest } from "../src/slack.ts";

const SECRET = "fake-signing-secret";
const BOT = "xoxb-fake-bot-token";
const GH = "ghp_fakegithubtoken";
const USER = "U_ALLOWED";
const REPO = "anee5h/trip-planner";
const SHA = "a".repeat(40);
const NEW_SHA = "b".repeat(40);
const env: Env = {
  SLACK_SIGNING_SECRET: SECRET,
  SLACK_BOT_TOKEN: BOT,
  ALLOWED_SLACK_USER_ID: USER,
  GITHUB_TOKEN: GH,
  ALLOWED_REPO: REPO,
  FEEDBACK_PREFIX: "@codex",
};
const RESP_URL = "https://hooks.slack.com/actions/fake";
const FOOTER = "\n\n---\n_Posted from Slack review gate._";

type Call = { method: string; url: string; body: any };
let calls: Call[];
let pending: Promise<unknown>[];
let routes: Record<string, () => Response | Promise<Response>>;
const ctx = { waitUntil: (p: Promise<unknown>) => void pending.push(p) };
const flush = () => Promise.all(pending);
const res = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status });
const pull = (o: any = {}) => ({
  state: "open",
  draft: false,
  user: { login: "anee5h" },
  head: { sha: SHA },
  labels: [],
  ...o,
});

const sign = (
  body: string,
  ts = Math.floor(Date.now() / 1000),
  secret = SECRET,
) => ({
  "x-slack-request-timestamp": String(ts),
  "x-slack-signature":
    "v0=" +
    createHmac("sha256", secret).update(`v0:${ts}:${body}`).digest("hex"),
});
const post = (
  payload: unknown,
  headers?: Record<string, string>,
  path = "/slack/interactions",
) => {
  const body = "payload=" + encodeURIComponent(JSON.stringify(payload));
  return worker.fetch(
    new Request("https://w.example" + path, {
      method: "POST",
      body,
      headers: headers ?? sign(body),
    }),
    env,
    ctx,
  );
};
const value = (o: any = {}) => JSON.stringify({ r: REPO, n: 7, s: SHA, ...o });
const click = (action_id: string, o: any = {}) => ({
  type: "block_actions",
  user: { id: USER },
  trigger_id: "trig1",
  response_url: RESP_URL,
  channel: { id: "C1" },
  message: {
    ts: "111.222",
    blocks: [
      {
        type: "section",
        block_id: "summary",
        text: { type: "mrkdwn", text: "PR 7" },
      },
      { type: "actions", block_id: "review_actions", elements: [] },
    ],
  },
  actions: [{ action_id, value: value() }],
  ...o,
});
const submit = (
  text: string,
  meta: any = { r: REPO, n: 7, s: SHA, channel: "C1", ts: "111.222" },
) => ({
  type: "view_submission",
  user: { id: USER },
  view: {
    callback_id: "review_feedback_modal",
    private_metadata: JSON.stringify(meta),
    state: { values: { fb: { text: { value: text } } } },
  },
});
const find = (re: RegExp) =>
  calls.filter((c) => re.test(`${c.method} ${c.url}`));
const updates = () => find(/slack\.com\/api\/chat\.update/);
const COMMENTS_GET =
  "GET /repos/anee5h/trip-planner/issues/7/comments?per_page=100&page=1";
const reviewPosts = () => find(/POST .*\/pulls\/7\/reviews/);
const ephemerals = () => find(/hooks\.slack\.com/);

beforeEach(() => {
  calls = [];
  pending = [];
  routes = {
    "GET /repos/anee5h/trip-planner/pulls/7": () => res(200, pull()),
    "GET /user": () => res(200, { login: "someone-else" }),
    "GET /repos/anee5h/trip-planner/pulls/7/reviews?per_page=100&page=1": () =>
      res(200, []),
    [`GET /repos/anee5h/trip-planner/commits/${SHA}/check-runs?per_page=100&page=1`]:
      () =>
        res(200, {
          check_runs: [
            { name: "ci", status: "completed", conclusion: "success" },
          ],
        }),
    "POST /repos/anee5h/trip-planner/pulls/7/reviews": () => res(200),
    "POST /repos/anee5h/trip-planner/labels": () => res(201),
    "POST /repos/anee5h/trip-planner/issues/7/labels": () => res(200),
    "POST /repos/anee5h/trip-planner/issues/7/comments": () => res(201),
    [COMMENTS_GET]: () => res(200, []),
  };
  vi.stubGlobal("fetch", async (input: any, init: any = {}) => {
    const url = String(input);
    const method = init.method ?? "GET";
    calls.push({
      method,
      url,
      body: init.body ? JSON.parse(init.body) : undefined,
    });
    if (
      url.startsWith("https://slack.com/api/") ||
      url.startsWith("https://hooks.slack.com/")
    )
      return res(200, { ok: true });
    const handler =
      routes[`${method} ${url.replace("https://api.github.com", "")}`];
    if (!handler) throw new Error("unexpected request " + method + " " + url);
    return handler();
  });
});
afterEach(() => {
  // No flow, ever, may merge or enable auto-merge.
  for (const c of calls) {
    expect(c.url).not.toMatch(/\/merge$/);
    expect(c.url).not.toMatch(/graphql/);
    expect(JSON.stringify(c.body ?? "")).not.toMatch(/auto_?merge/i);
  }
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("signature", () => {
  const body = "payload=%7B%7D";
  it("accepts a valid signature", async () => {
    expect((await post({ type: "x" })).status).toBe(200);
  });
  it.each([
    ["wrong secret", () => sign(body, undefined, "other")],
    ["tampered body", () => sign(body + "x")],
    ["old timestamp", () => sign(body, Math.floor(Date.now() / 1000) - 301)],
    ["future timestamp", () => sign(body, Math.floor(Date.now() / 1000) + 301)],
    ["missing headers", () => ({})],
    [
      "uppercase hex",
      () => ({
        ...sign(body),
        "x-slack-signature": sign(body)["x-slack-signature"].toUpperCase(),
      }),
    ],
    [
      "odd version prefix",
      () => ({
        ...sign(body),
        "x-slack-signature": sign(body)["x-slack-signature"].replace(
          "v0",
          "v1",
        ),
      }),
    ],
    [
      "non-numeric timestamp",
      () => ({ ...sign(body), "x-slack-request-timestamp": "abc" }),
    ],
  ])("rejects %s with 401 and empty body", async (_n, mk) => {
    const r = await worker.fetch(
      new Request("https://w.example/slack/interactions", {
        method: "POST",
        body,
        headers: mk(),
      }),
      env,
      ctx,
    );
    expect(r.status).toBe(401);
    expect(await r.text()).toBe("");
  });
  it("verifySlackRequest accepts valid headers", async () => {
    expect(
      await verifySlackRequest(SECRET, new Headers(sign(body)), body),
    ).toBe(true);
  });
  it("timingSafeEqual handles equal, unequal and different-length inputs", () => {
    expect(timingSafeEqual("abc", "abc")).toBe(true);
    expect(timingSafeEqual("abc", "abd")).toBe(false);
    expect(timingSafeEqual("abc", "abcd")).toBe(false);
    expect(timingSafeEqual("abcd", "abc")).toBe(false);
    expect(timingSafeEqual("", "")).toBe(true);
    expect(timingSafeEqual("", "a")).toBe(false);
  });
});

describe("routing and config", () => {
  it("healthz ok, everything else 404", async () => {
    const ok = await worker.fetch(
      new Request("https://w.example/healthz"),
      env,
      ctx,
    );
    expect([ok.status, await ok.text()]).toEqual([200, "ok"]);
    for (const [m, p] of [
      ["GET", "/slack/interactions"],
      ["POST", "/"],
      ["POST", "/healthz"],
    ]) {
      const r = await worker.fetch(
        new Request("https://w.example" + p, { method: m }),
        env,
        ctx,
      );
      expect(r.status).toBe(404);
    }
  });
  it.each([
    "SLACK_SIGNING_SECRET",
    "SLACK_BOT_TOKEN",
    "ALLOWED_SLACK_USER_ID",
    "GITHUB_TOKEN",
  ])("fails closed with 500 and no detail when %s is missing", async (k) => {
    const r = await worker.fetch(
      new Request("https://w.example/slack/interactions", {
        method: "POST",
        body: "x",
      }),
      { ...env, [k]: "" },
      ctx,
    );
    expect(r.status).toBe(500);
    expect(await r.text()).toBe("");
  });
});

describe("authorization", () => {
  it("ignores other Slack users", async () => {
    const r = await post(click("review_approve", { user: { id: "U_OTHER" } }));
    await flush();
    expect(r.status).toBe(200);
    expect(JSON.stringify(ephemerals().map((c) => c.body))).toContain(
      "Not allowed",
    );
    expect(calls.filter((c) => c.url.includes("github"))).toHaveLength(0);
  });
  it.each([
    ["wrong repo", { r: "evil/repo" }],
    ["short sha", { s: "abc123" }],
    ["uppercase sha", { s: "A".repeat(40) }],
    ["string n", { n: "7" }],
    ["float n", { n: 7.5 }],
    ["zero n", { n: 0 }],
  ])("rejects %s in button value", async (_n, o) => {
    for (const id of ["review_approve", "review_feedback"]) {
      const r = await post(
        click(id, { actions: [{ action_id: id, value: value(o) }] }),
      );
      await flush();
      expect(r.status).toBe(200);
    }
    expect(
      calls.filter(
        (c) => c.url.includes("github") || c.url.includes("views.open"),
      ),
    ).toHaveLength(0);
    expect(ephemerals()).toHaveLength(2);
  });
  it("review_diff is a no-op", async () => {
    const r = await post(click("review_diff"));
    await flush();
    expect([r.status, await r.text(), calls.length]).toEqual([200, "", 0]);
  });
});

describe("approve", () => {
  it("posts exactly one APPROVE review at the button sha and retires the buttons", async () => {
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(1);
    expect(reviewPosts()[0].body).toMatchObject({
      commit_id: SHA,
      event: "APPROVE",
    });
    const blocks = updates()[0].body.blocks;
    expect(blocks.some((b: any) => b.block_id === "review_actions")).toBe(
      false,
    );
    expect(blocks[0].block_id).toBe("summary");
    expect(JSON.stringify(blocks[1])).toContain(`Approved by <@${USER}>`);
  });
  it.each([
    ["stale sha", () => res(200, pull({ head: { sha: NEW_SHA } }))],
    ["closed PR", () => res(200, pull({ state: "closed" }))],
    ["draft PR", () => res(200, pull({ draft: true }))],
  ])("%s: marks outdated, no review POST", async (_n, mk) => {
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = mk;
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(updates()[0].body.blocks)).toContain(
      "Outdated: PR changed since this message",
    );
  });
  it("failing check stops before review", async () => {
    routes[
      `GET /repos/anee5h/trip-planner/commits/${SHA}/check-runs?per_page=100&page=1`
    ] = () =>
      res(200, {
        check_runs: [
          { name: "e2e", status: "completed", conclusion: "timed_out" },
        ],
      });
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain("e2e");
    expect(updates()).toHaveLength(0);
  });
  it("latest CHANGES_REQUESTED stops before review; a later approval from same user clears it", async () => {
    routes[
      "GET /repos/anee5h/trip-planner/pulls/7/reviews?per_page=100&page=1"
    ] = () =>
      res(200, [{ user: { login: "bob" }, state: "CHANGES_REQUESTED" }]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain("bob");

    calls = [];
    routes[
      "GET /repos/anee5h/trip-planner/pulls/7/reviews?per_page=100&page=1"
    ] = () =>
      res(200, [
        { user: { login: "bob" }, state: "CHANGES_REQUESTED" },
        { user: { login: "bob" }, state: "APPROVED" },
      ]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(1);
  });
  it("self-authored PR skips the review call and uses the label fallback", async () => {
    routes["GET /user"] = () => res(200, { login: "Anee5h" });
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(find(/POST .*\/labels/).map((c) => c.body)).toEqual([
      { name: "slack-approved", color: "0e8a16" },
      { labels: ["slack-approved"] },
    ]);
    expect(find(/POST .*issues\/7\/comments/)[0].body.body).toContain(
      "GitHub does not allow approving your own PR",
    );
    expect(JSON.stringify(updates()[0].body.blocks)).toContain(
      "slack-approved",
    );
  });
  it("422 own-PR from GitHub falls back without throwing", async () => {
    routes["POST /repos/anee5h/trip-planner/pulls/7/reviews"] = () =>
      res(422, { message: "Can not approve your own pull request" });
    const r = await post(click("review_approve"));
    await flush();
    expect(r.status).toBe(200);
    expect(reviewPosts()).toHaveLength(1);
    expect(find(/issues\/7\/labels/)).toHaveLength(1);
    expect(find(/POST .*issues\/7\/comments/)).toHaveLength(1);
  });
  it("double click does not duplicate label or comment", async () => {
    routes["GET /user"] = () => res(200, { login: "anee5h" });
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ labels: [{ name: "slack-approved" }] }));
    routes[COMMENTS_GET] = () =>
      res(200, [owned(`Approved from Slack at ${SHA}`)]);
    await post(click("review_approve"));
    await flush();
    expect(find(/POST/).filter((c) => c.url.includes("github"))).toHaveLength(
      0,
    );
    expect(updates()).toHaveLength(1);
  });
  it("other 422 is reported, not treated as approval", async () => {
    routes["POST /repos/anee5h/trip-planner/pulls/7/reviews"] = () =>
      res(422, { message: "Something else" });
    await post(click("review_approve"));
    await flush();
    expect(updates()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain("422");
  });
});

describe("feedback", () => {
  it("opens the modal with trigger_id and metadata under limits", async () => {
    const r = await post(click("review_feedback"));
    expect(r.status).toBe(200);
    const open = find(/views\.open/)[0].body;
    expect(open.trigger_id).toBe("trig1");
    expect(open.view.title.text.length).toBeLessThanOrEqual(24);
    expect(open.view.callback_id).toBe("review_feedback_modal");
    expect(open.view.private_metadata.length).toBeLessThan(3000);
    expect(JSON.parse(open.view.private_metadata)).toMatchObject({
      r: REPO,
      n: 7,
      s: SHA,
      channel: "C1",
      ts: "111.222",
    });
    expect(open.view.blocks[0]).toMatchObject({
      block_id: "fb",
      element: { action_id: "text", multiline: true, max_length: 3000 },
    });
  });
  it("omits blocks from metadata when the message is too large", async () => {
    const big = click("review_feedback");
    big.message.blocks.push({
      type: "section",
      text: { type: "mrkdwn", text: "x".repeat(3000) },
    });
    await post(big);
    const meta = find(/views\.open/)[0].body.view.private_metadata;
    expect(meta.length).toBeLessThan(3000);
    expect(JSON.parse(meta).b).toBeUndefined();
  });
  it("rejects empty text with a field error and posts nothing", async () => {
    const r = await post(submit("   \n "));
    await flush();
    expect((await r.json()).response_action).toBe("errors");
    expect(calls).toHaveLength(0);
  });
  it("posts one comment with prefix and footer, then appends a context line", async () => {
    const r = await post(
      submit("  fix the header  ", {
        r: REPO,
        n: 7,
        s: SHA,
        channel: "C1",
        ts: "1.2",
        b: [{ type: "section", block_id: "summary" }],
      }),
    );
    expect(await r.json()).toEqual({ response_action: "clear" });
    await flush();
    const comments = find(/issues\/7\/comments/);
    expect(comments).toHaveLength(1);
    expect(comments[0].body.body).toBe("@codex fix the header" + FOOTER);
    expect(JSON.stringify(updates()[0].body.blocks)).toContain(
      "Feedback sent by <@U_ALLOWED>: fix the header",
    );
  });
  it("closed or merged PR: no comment, user is told in a DM", async () => {
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ state: "closed", merged: true }));
    await post(submit("hello"));
    await flush();
    expect(find(/comments/)).toHaveLength(0);
    const dm = find(/chat\.postMessage/)[0].body;
    expect(dm.channel).toBe(USER);
    expect(dm.text).toContain("merged");
    expect(dm.text).toContain("hello");
  });
  it("older commit is noted, and text is capped at 3000", async () => {
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ head: { sha: NEW_SHA } }));
    await post(submit("y".repeat(4000)));
    await flush();
    const body = find(/comments/)[0].body.body as string;
    expect(body).toContain("(posted against older commit aaaaaaa)");
    expect(body.endsWith(FOOTER)).toBe(true);
    expect(body.split("y").length - 1).toBe(3000);
  });
  it("comment failure DMs the status and the typed text, without tokens", async () => {
    routes["POST /repos/anee5h/trip-planner/issues/7/comments"] = () =>
      res(403, { message: "nope" });
    await post(submit("please change X"));
    await flush();
    const dm = find(/chat\.postMessage/)[0].body;
    expect(dm.text).toContain("403");
    expect(dm.text).toContain("please change X");
    expect(JSON.stringify(dm)).not.toContain(GH);
    expect(updates()).toHaveLength(0);
  });
  it("without stored blocks, confirms in the thread instead of chat.update", async () => {
    await post(submit("note"));
    await flush();
    expect(updates()).toHaveLength(0);
    expect(find(/chat\.postMessage/)[0].body).toMatchObject({
      channel: "C1",
      thread_ts: "111.222",
    });
  });
});

describe("response time and secrecy", () => {
  it("returns 200 while the GitHub fetch is still pending", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = async () => {
      await gate;
      return res(200, pull());
    };
    const r = await post(click("review_approve"));
    expect(r.status).toBe(200);
    expect(reviewPosts()).toHaveLength(0);
    expect(updates()).toHaveLength(0);
    release();
    await flush();
    expect(reviewPosts()).toHaveLength(1);
  });
  it("never logs secrets or feedback text", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map(
      (m) => vi.spyOn(console, m).mockImplementation(() => {}),
    );
    routes["POST /repos/anee5h/trip-planner/issues/7/comments"] = () =>
      res(500, { message: GH });
    await post(click("review_approve"));
    await post(submit("super secret feedback text"));
    await post(click("review_feedback"));
    await post({ type: "x" }, sign("bad"));
    await flush();
    const out = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    expect(out).toContain("approve");
    for (const s of [SECRET, BOT, GH, "super secret feedback text", "Bearer"])
      expect(out).not.toContain(s);
  });
  it("a throwing Slack call still returns an empty 200", async () => {
    vi.stubGlobal("fetch", () => {
      throw new Error(`boom ${GH}`);
    });
    const r = await post(click("review_feedback"));
    expect([r.status, await r.text()]).toEqual([200, ""]);
  });
});

const owned = (body: string, login = "Anee5h") => ({ body, user: { login } });
const own = () => {
  routes["GET /user"] = () => res(200, { login: "anee5h" });
};
const LABELS_POST = "POST /repos/anee5h/trip-planner/issues/7/labels";
const COMMENTS_POST = "POST /repos/anee5h/trip-planner/issues/7/comments";
const REVIEWS =
  "GET /repos/anee5h/trip-planner/pulls/7/reviews?per_page=100&page=";
const CHECKS = `GET /repos/anee5h/trip-planner/commits/${SHA}/check-runs?per_page=100&page=`;
const fillers = (n: number, state = "APPROVED") =>
  Array.from({ length: n }, (_, i) => ({ user: { login: `u${i}` }, state }));
const run = (status: string, conclusion: string | null, name = "c") => ({
  name,
  status,
  conclusion,
});
const setChecks = (runs: unknown[]) => {
  routes[CHECKS + "1"] = () => res(200, { check_runs: runs });
};
const noGithubWrites = () =>
  expect(find(/POST .*api\.github\.com/)).toHaveLength(0);

describe("approve: GitHub failures are not success", () => {
  it.each([
    [
      "network failure (status 0)",
      () => {
        throw new Error("net");
      },
    ],
    ["5xx", () => res(502)],
  ])("label POST %s: no approved message", async (_n, fail) => {
    own();
    routes[LABELS_POST] = fail;
    await post(click("review_approve"));
    await flush();
    expect(updates()).toHaveLength(0);
    expect(find(/POST .*issues\/7\/comments/)).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain("label");
  });
  it("label creation failing (not 422) stops before labelling", async () => {
    own();
    routes["POST /repos/anee5h/trip-planner/labels"] = () => res(500);
    await post(click("review_approve"));
    await flush();
    expect(find(/issues\/7\/labels/)).toHaveLength(0);
    expect(updates()).toHaveLength(0);
  });
  it.each([
    ["500", () => res(500)],
    [
      "network failure (status 0)",
      () => {
        throw new Error("net");
      },
    ],
  ])("label ok but comment %s: not approved, error shown", async (_n, fail) => {
    own();
    routes[COMMENTS_POST] = fail;
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    await post(click("review_approve"));
    await flush();
    expect(updates()).toHaveLength(0);
    expect(JSON.stringify(spy.mock.calls)).toContain("comment_failed");
    const msg = JSON.stringify(ephemerals()[0].body);
    expect(msg).toContain("Could not record the approval for this commit");
    expect(msg).toContain("Try Approve again");
  });
  it("retry after a comment failure posts the comment and shows approved", async () => {
    own();
    routes[COMMENTS_POST] = () => res(500);
    await post(click("review_approve"));
    await flush();
    expect(updates()).toHaveLength(0);
    // Label is now on the PR; the comment succeeds on the second click.
    calls = [];
    routes[COMMENTS_POST] = () => res(201);
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ labels: [{ name: "slack-approved" }] }));
    await post(click("review_approve"));
    await flush();
    expect(find(/issues\/7\/labels/)).toHaveLength(0);
    expect(find(/POST .*issues\/7\/comments/)).toHaveLength(1);
    expect(updates()).toHaveLength(1);
  });
  it("owner lookup failure fails closed", async () => {
    routes["GET /user"] = () => res(500);
    await post(click("review_approve"));
    await flush();
    expect(updates()).toHaveLength(0);
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain(
      "Could not verify the GitHub token owner; try again.",
    );
    noGithubWrites();
  });
  it("stale label and comment fails: not approved", async () => {
    own();
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ labels: [{ name: "slack-approved" }] }));
    routes[COMMENTS_POST] = () => res(500);
    await post(click("review_approve"));
    await flush();
    expect(updates()).toHaveLength(0);
  });
  it("comment lookup failure fails closed", async () => {
    own();
    routes[COMMENTS_GET] = () => res(500);
    await post(click("review_approve"));
    await flush();
    expect(updates()).toHaveLength(0);
    noGithubWrites();
  });
});

describe("approve: SHA-stamped record", () => {
  it("stale label from an older SHA: posts a new stamped comment, keeps the label", async () => {
    own();
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ labels: [{ name: "slack-approved" }] }));
    routes[COMMENTS_GET] = () =>
      res(200, [owned(`Approved from Slack at ${NEW_SHA}`)]);
    await post(click("review_approve"));
    await flush();
    const posts = find(/POST .*issues\/7\/comments/);
    expect(posts).toHaveLength(1);
    expect(posts[0].body.body).toContain(`Approved from Slack at ${SHA}`);
    expect(find(/issues\/7\/labels/)).toHaveLength(0);
    expect(JSON.stringify(updates()[0].body.blocks)).toContain(SHA.slice(0, 7));
  });
  it("same SHA double click posts nothing new", async () => {
    own();
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ labels: [{ name: "slack-approved" }] }));
    routes[COMMENTS_GET] = () =>
      res(200, [owned(`Approved from Slack at ${SHA}\n\nx`)]);
    await post(click("review_approve"));
    await flush();
    noGithubWrites();
    expect(updates()).toHaveLength(1);
  });
});

describe("approve: gate checks", () => {
  it("in-progress check blocks", async () => {
    setChecks([
      run("completed", "success", "a"),
      run("in_progress", null, "slow"),
    ]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain(
      "Checks still running: slow",
    );
  });
  it("zero check runs blocks", async () => {
    setChecks([]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain(
      "No checks reported yet",
    );
  });
  it("skipped and neutral are fine", async () => {
    setChecks([
      run("completed", "skipped", "a"),
      run("completed", "neutral", "b"),
      run("completed", "success", "c"),
    ]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(1);
  });
  it.each(["stale", "startup_failure"])("%s blocks", async (c) => {
    setChecks([run("completed", c, "bad")]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain("bad");
  });
  it("a failing check on page 2 is seen", async () => {
    routes[CHECKS + "1"] = () =>
      res(200, {
        check_runs: Array.from({ length: 100 }, (_, i) =>
          run("completed", "success", `ok${i}`),
        ),
      });
    routes[CHECKS + "2"] = () =>
      res(200, { check_runs: [run("completed", "failure", "late")] });
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain("late");
  });
});

describe("approve: pagination", () => {
  it("CHANGES_REQUESTED on page 2 blocks", async () => {
    routes[REVIEWS + "1"] = () => res(200, fillers(100));
    routes[REVIEWS + "2"] = () =>
      res(200, [{ user: { login: "bob" }, state: "CHANGES_REQUESTED" }]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(0);
    expect(JSON.stringify(ephemerals()[0].body)).toContain("bob");
  });
  it("APPROVED on page 2 supersedes CHANGES_REQUESTED on page 1", async () => {
    routes[REVIEWS + "1"] = () =>
      res(200, [
        { user: { login: "bob" }, state: "CHANGES_REQUESTED" },
        ...fillers(99),
      ]);
    routes[REVIEWS + "2"] = () =>
      res(200, [{ user: { login: "bob" }, state: "APPROVED" }]);
    await post(click("review_approve"));
    await flush();
    expect(reviewPosts()).toHaveLength(1);
  });
  it("hitting the page cap blocks", async () => {
    for (let i = 1; i <= 10; i++)
      routes[REVIEWS + i] = () => res(200, fillers(100));
    await post(click("review_approve"));
    await flush();
    expect(find(/reviews\?per_page=100&page=/)).toHaveLength(10);
    expect(reviewPosts()).toHaveLength(0);
    expect(updates()).toHaveLength(0);
  });
});

describe("feedback after approval", () => {
  it("does not write saved blocks back; replies in the thread", async () => {
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ labels: [{ name: "slack-approved" }] }));
    await post(
      submit("late note", {
        r: REPO,
        n: 7,
        s: SHA,
        channel: "C1",
        ts: "1.2",
        b: [{ type: "actions", block_id: "review_actions" }],
      }),
    );
    await flush();
    expect(find(/POST .*issues\/7\/comments/)).toHaveLength(1);
    expect(updates()).toHaveLength(0);
    expect(find(/chat\.postMessage/)[0].body).toMatchObject({
      channel: "C1",
      thread_ts: "1.2",
    });
  });
});

describe("approve: stamp must be authored by the token owner", () => {
  const labelled = () => {
    own();
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ labels: [{ name: "slack-approved" }] }));
  };
  it.each([
    [
      "from a different login",
      owned(`Approved from Slack at ${SHA}`, "stranger"),
    ],
    ["quoted mid-body", owned(`> quoting\nApproved from Slack at ${SHA}`)],
    [
      "with a trailing suffix on the first line",
      owned(`Approved from Slack at ${SHA}0`),
    ],
    [
      "without an author",
      { body: `Approved from Slack at ${SHA}`, user: null },
    ],
  ])(
    "a matching stamp %s does not count: new stamp is posted",
    async (_n, forged) => {
      labelled();
      routes[COMMENTS_GET] = () => res(200, [forged]);
      await post(click("review_approve"));
      await flush();
      const posts = find(/POST .*issues\/7\/comments/);
      expect(posts).toHaveLength(1);
      expect(posts[0].body.body.split("\n")[0]).toBe(
        `Approved from Slack at ${SHA}`,
      );
      expect(updates()).toHaveLength(1);
    },
  );
  it("a stamp from the token owner counts (any letter case), even with CRLF", async () => {
    labelled();
    routes[COMMENTS_GET] = () =>
      res(200, [owned(`Approved from Slack at ${SHA}\r\nmore`, "ANEE5H")]);
    await post(click("review_approve"));
    await flush();
    noGithubWrites();
    expect(updates()).toHaveLength(1);
  });
});

describe("approve: stamp comment names the short sha", () => {
  it("the comment keeps the exact stamp first line and mentions the 7 char sha", async () => {
    routes["GET /user"] = () => res(200, { login: "anee5h" });
    await post(click("review_approve"));
    await flush();
    const body: string = find(/POST .*issues\/7\/comments/)[0].body.body;
    expect(body.split("\n")[0]).toBe(`Approved from Slack at ${SHA}`);
    expect(body).toContain(`commit ${SHA.slice(0, 7)}`);
  });
});

describe("loop_hold", () => {
  const LABELS = "/repos/anee5h/trip-planner/issues/7/labels";
  const loopClick = (o: any = {}) =>
    click("loop_hold", {
      message: {
        ts: "111.222",
        blocks: [
          {
            type: "section",
            block_id: "s",
            text: { type: "mrkdwn", text: "x" },
          },
          { type: "actions", block_id: "loop_actions", elements: [] },
        ],
      },
      actions: [{ action_id: "loop_hold", value: value() }],
      ...o,
    });
  beforeEach(() => {
    routes[`POST ${LABELS}`] = () => res(200);
    routes[`DELETE ${LABELS}/slack-approved`] = () => res(200);
  });

  it("labels needs-human, removes slack-approved, comments and retires the button", async () => {
    await post(loopClick());
    await flush();
    expect(find(new RegExp(`POST .*${LABELS}`)).map((c) => c.body)).toEqual([
      { labels: ["needs-human"] },
    ]);
    expect(find(/DELETE .*labels\/slack-approved/)).toHaveLength(1);
    expect(find(/POST .*issues\/7\/comments/)[0].body.body).toBe(
      `Held from Slack at ${SHA}`,
    );
    const blocks = JSON.stringify(updates()[0].body.blocks);
    expect(blocks).toContain("Held by");
    expect(blocks).not.toContain("loop_actions");
    expect(reviewPosts()).toHaveLength(0);
  });
  it("an unlabelled PR (404 on removal) is still held", async () => {
    routes[`DELETE ${LABELS}/slack-approved`] = () => res(404);
    await post(loopClick());
    await flush();
    expect(
      updates()[0].body.blocks.some((b: any) => b.type === "context"),
    ).toBe(true);
  });
  it("other Slack users, a bad value and a moved head change nothing", async () => {
    await post(loopClick({ user: { id: "U_OTHER" } }));
    await post(
      loopClick({
        actions: [{ action_id: "loop_hold", value: value({ r: "evil/repo" }) }],
      }),
    );
    routes["GET /repos/anee5h/trip-planner/pulls/7"] = () =>
      res(200, pull({ head: { sha: NEW_SHA } }));
    await post(loopClick());
    await flush();
    expect(find(new RegExp(`POST .*${LABELS}`))).toHaveLength(0);
    expect(find(/DELETE/)).toHaveLength(0);
    expect(JSON.stringify(updates()[0].body.blocks)).toContain("Outdated");
  });
  it("a label failure is reported and nothing else is written", async () => {
    routes[`POST ${LABELS}`] = () => res(403);
    await post(loopClick());
    await flush();
    expect(find(/DELETE/)).toHaveLength(0);
    expect(find(/POST .*issues\/7\/comments/)).toHaveLength(0);
    expect(JSON.stringify(ephemerals().map((c) => c.body))).toContain(
      "Could not hold",
    );
  });
});
