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
const FAILED = ["failure", "timed_out", "cancelled", "action_required"];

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
    async addApprovalLabel(r: string, n: number) {
      // 422 = label already exists, which is fine.
      await call("POST", `/repos/${r}/labels`, {
        name: APPROVAL_LABEL,
        color: "0e8a16",
      });
      return call("POST", `/repos/${r}/issues/${n}/labels`, {
        labels: [APPROVAL_LABEL],
      });
    },
    /** Returns a human reason the PR must not be approved, or null. Fails closed. */
    async gateProblem(
      r: string,
      n: number,
      sha: string,
    ): Promise<string | null> {
      const reviews = await call<
        { user: { login: string } | null; state: string }[]
      >("GET", `/repos/${r}/pulls/${n}/reviews?per_page=100`);
      const checks = await call<{
        check_runs: {
          name: string;
          status: string;
          conclusion: string | null;
        }[];
      }>("GET", `/repos/${r}/commits/${sha}/check-runs?per_page=100`);
      if (reviews.status !== 200 || checks.status !== 200) {
        return `Could not verify the gate (GitHub ${reviews.status}/${checks.status}).`;
      }
      const latest = new Map<string, string>();
      for (const rv of reviews.json) {
        if (
          rv.user &&
          ["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(rv.state)
        )
          latest.set(rv.user.login, rv.state);
      }
      const blockers = [...latest].filter(([, s]) => s === "CHANGES_REQUESTED");
      if (blockers.length)
        return `Changes requested by ${blockers.map(([u]) => u).join(", ")}.`;
      const failed = checks.json.check_runs.filter(
        (c) => c.status === "completed" && FAILED.includes(c.conclusion ?? ""),
      );
      if (failed.length)
        return `Failing checks: ${failed.map((c) => c.name).join(", ")}.`;
      return null;
    },
  };
}
