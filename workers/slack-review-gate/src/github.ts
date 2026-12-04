export interface Pull {
  state: string;
  draft: boolean;
  merged?: boolean;
  user: { login: string };
  head: { sha: string };
  labels: { name: string }[];
}

export type GhResult<T = unknown> = { status: number; json: T };

export const APPROVAL_LABEL = "slack-approved";
const FAILED = [
  "failure",
  "timed_out",
  "cancelled",
  "action_required",
  "stale",
  "startup_failure",
];
const MAX_PAGES = 10;

interface CheckRun {
  name: string;
  status: string;
  conclusion: string | null;
}

/** Reads every page (100 per page, max 10). `problem` is set on any error or when the cap is hit. */
async function pages<T>(
  call: <R>(m: string, p: string) => Promise<GhResult<R>>,
  path: string,
  pick: (json: unknown) => T[],
): Promise<{ items: T[]; problem?: string }> {
  const items: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await call<unknown>("GET", `${path}?per_page=100&page=${page}`);
    if (res.status !== 200) return { items, problem: `GitHub ${res.status}` };
    const batch = pick(res.json) ?? [];
    items.push(...batch);
    if (batch.length < 100) return { items };
  }
  return { items, problem: "too many results to verify" };
}

export function github(token: string) {
  const call = async <T = unknown>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<GhResult<T>> => {
    try {
      const res = await fetch(`https://api.github.com${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/vnd.github+json",
          "x-github-api-version": "2022-11-28",
          "user-agent": "meguruto-slack-review",
          ...(body ? { "content-type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      return {
        status: res.status,
        json: (await res.json().catch(() => null)) as T,
      };
    } catch {
      return { status: 0, json: null as T };
    }
  };
  return {
    pull: (r: string, n: number) => call<Pull>("GET", `/repos/${r}/pulls/${n}`),
    me: () => call<{ login: string }>("GET", "/user"),
    review: (r: string, n: number, sha: string) =>
      call<{ message?: string }>("POST", `/repos/${r}/pulls/${n}/reviews`, {
        commit_id: sha,
        event: "APPROVE",
        body: "Approved from Slack.",
      }),
    comment: (r: string, n: number, body: string) =>
      call("POST", `/repos/${r}/issues/${n}/comments`, { body }),
    addLabel: (r: string, n: number, label: string) =>
      call("POST", `/repos/${r}/issues/${n}/labels`, { labels: [label] }),
    // 404 = the PR did not carry the label: nothing to remove.
    removeLabel: (r: string, n: number, label: string) =>
      call("DELETE", `/repos/${r}/issues/${n}/labels/${label}`),
    async addApprovalLabel(r: string, n: number): Promise<GhResult> {
      // 201 = created, 422 = already exists; anything else (0, 5xx) is a real failure.
      const made = await call("POST", `/repos/${r}/labels`, {
        name: APPROVAL_LABEL,
        color: "0e8a16",
      });
      if (made.status !== 201 && made.status !== 422) return made;
      return call("POST", `/repos/${r}/issues/${n}/labels`, {
        labels: [APPROVAL_LABEL],
      });
    },
    /** Whether the token owner already posted a comment whose first line is exactly `stamp`. Fails closed (ok:false) on errors. */
    async hasComment(r: string, n: number, stamp: string, author: string) {
      const all = await pages<{
        body?: string;
        user?: { login: string } | null;
      }>(call, `/repos/${r}/issues/${n}/comments`, (j) => j as never);
      if (all.problem) return { ok: false, found: false };
      const me = author.toLowerCase();
      return {
        ok: true,
        found: all.items.some(
          (c) =>
            c.user?.login.toLowerCase() === me &&
            (c.body ?? "").split("\n")[0].trimEnd() === stamp,
        ),
      };
    },
    /** Returns a human reason the PR must not be approved, or null. Fails closed. */
    async gateProblem(
      r: string,
      n: number,
      sha: string,
    ): Promise<string | null> {
      const reviews = await pages<{
        user: { login: string } | null;
        state: string;
      }>(call, `/repos/${r}/pulls/${n}/reviews`, (j) => j as never);
      const checks = await pages<CheckRun>(
        call,
        `/repos/${r}/commits/${sha}/check-runs`,
        (j) => (j as { check_runs: CheckRun[] }).check_runs,
      );
      if (reviews.problem || checks.problem)
        return `Could not verify the gate (${reviews.problem ?? checks.problem}).`;

      // Reviews are chronological: the last state per user wins.
      const latest = new Map<string, string>();
      for (const rv of reviews.items) {
        if (
          rv.user &&
          ["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(rv.state)
        )
          latest.set(rv.user.login, rv.state);
      }
      const blockers = [...latest].filter(([, s]) => s === "CHANGES_REQUESTED");
      if (blockers.length)
        return `Changes requested by ${blockers.map(([u]) => u).join(", ")}.`;
      const names = (l: CheckRun[]) => l.map((c) => c.name).join(", ");
      const failed = checks.items.filter(
        (c) => c.status === "completed" && FAILED.includes(c.conclusion ?? ""),
      );
      if (failed.length) return `Failing checks: ${names(failed)}.`;
      const running = checks.items.filter((c) => c.status !== "completed");
      if (running.length) return `Checks still running: ${names(running)}.`;
      if (!checks.items.length) return "No checks reported yet.";
      return null;
    },
  };
}
