// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  classifyFiles,
  dataReason,
  decideMerge,
  loopHandles,
  priorityOf,
  queueHeadOf,
} from "../loop-policy.mjs";

const SHA = "a".repeat(40);
const NEW = "b".repeat(40);
const pr = (o = {}) => ({
  number: 10,
  title: "feat(ux): thing (KAI-100)",
  state: "open",
  draft: false,
  user: { login: "anee5h" },
  base: { ref: "main" },
  head: { sha: SHA, ref: "loop/KAI-100-thing" },
  ...o,
});
const base = (o = {}) => ({
  pr: pr(),
  labels: ["loop", "priority:p2"],
  files: ["src/a.ts"],
  clear: true,
  approved: false,
  autoMergeOn: false,
  enabledSha: null,
  queueHead: { number: 10 },
  stats: { p2MergedToday: 0 },
  enabled: true,
  ...o,
});
const decide = (o) => decideMerge(base(o));

describe("classifyFiles", () => {
  it.each([
    "supabase/migrations/1.sql",
    "src/db/migration-helper.ts",
    "public/data/x.json",
    ".github/workflows/ci.yml",
    "workers/slack-review-gate/src/index.ts",
    "scripts/review-gate.mjs",
    "scripts/review-gate-logic.mjs",
    "scripts/loop-policy.mjs",
    "scripts/automerge-x.mjs",
    "scripts/update-open-prs.mjs",
    "scripts/slack-approved-merge.mjs",
  ])("hard: %s", (p) => expect(classifyFiles([p]).hard).toEqual([p]));
  it.each([
    "package.json",
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "functions/api/x.ts",
    "public/_headers",
  ])("soft: %s", (p) =>
    expect(classifyFiles([p])).toEqual({ hard: [], soft: [p] }),
  );
  it("src and docs are neither", () => {
    expect(
      classifyFiles(["src/a.ts", "docs/x.md", "public/robots.txt"]),
    ).toEqual({ hard: [], soft: [] });
  });
});

describe("priorityOf", () => {
  it.each([
    [["priority:p0"], "p0"],
    [["priority:p2"], "p2"],
    [[], "p1"],
    [["priority:p0", "priority:p2"], "p1"],
  ])("%j -> %s", (labels, want) => expect(priorityOf(labels)).toBe(want));
});

describe("decideMerge", () => {
  it("enables a clear P2 at the queue head, pinned to the head sha", () => {
    expect(decide()).toMatchObject({ action: "enable", sha: SHA });
  });

  describe("ignore", () => {
    it.each([
      ["closed", { pr: pr({ state: "closed" }) }],
      ["draft", { pr: pr({ draft: true }) }],
      ["base not main", { pr: pr({ base: { ref: "dev" } }) }],
      ["author is another user", { pr: pr({ user: { login: "someone" } }) }],
      ["branch name wrong", { pr: pr({ head: { sha: SHA, ref: "feat/x" } }) }],
      ["no loop label", { labels: ["priority:p2"] }],
    ])("%s", (_n, o) => expect(decide(o).action).toBe("ignore"));
  });

  describe("paused", () => {
    it.each([undefined, false, "true"])(
      "enabled=%j waits with a once-only comment",
      (enabled) => {
        expect(decide({ enabled })).toMatchObject({
          action: "wait",
          reason: "loop paused",
          key: "paused",
        });
      },
    );
    it("disables auto-merge that is already on", () => {
      expect(
        decide({ enabled: false, autoMergeOn: true, enabledSha: SHA }),
      ).toMatchObject({
        action: "disable",
        removeLabel: "slack-approved",
      });
    });
    it("does not label or hold while paused", () => {
      expect(decide({ enabled: false, files: ["supabase/x.sql"] }).action).toBe(
        "wait",
      );
    });
  });

  describe("hold (needs a human merge)", () => {
    it.each([
      ["hard path", { files: ["src/a.ts", ".github/workflows/x.yml"] }],
      [
        "hard path with slack-approved",
        {
          files: ["supabase/x.sql"],
          labels: ["loop", "priority:p0", "slack-approved"],
          approved: true,
        },
      ],
      ["data: title", { pr: pr({ title: "data: add spots" }) }],
      ["data(scope): title", { pr: pr({ title: "data(kanto): add spots" }) }],
      ["data label", { labels: ["loop", "data"] }],
      ["migration label", { labels: ["loop", "migration"] }],
      ["supabase label", { labels: ["loop", "supabase"] }],
    ])("%s", (_n, o) => {
      expect(decide(o)).toMatchObject({
        action: "hold",
        label: "needs-human",
        key: "hold",
      });
    });
    it("holds and also asks to disable auto-merge that is on", () => {
      expect(
        decide({
          files: ["public/data/a.json"],
          autoMergeOn: true,
          enabledSha: SHA,
        }),
      ).toMatchObject({
        action: "hold",
        disableAuto: true,
      });
    });
    it("a data title on a loop branch is held", () => {
      expect(decide({ pr: pr({ title: "data(x): y" }) }).action).toBe("hold");
    });
  });

  describe("needs-human label", () => {
    it("waits when off", () =>
      expect(decide({ labels: ["loop", "needs-human"] }).action).toBe("wait"));
    it("disables when on", () =>
      expect(
        decide({
          labels: ["loop", "needs-human"],
          autoMergeOn: true,
          enabledSha: SHA,
        }).action,
      ).toBe("disable"));
  });

  describe("review rules are never overridden", () => {
    it("waits when the reviews are not clear, with the gate's reason", () => {
      expect(
        decide({ clear: false, clearReason: "waiting for Devin" }),
      ).toMatchObject({
        action: "wait",
        reason: "waiting for Devin",
      });
    });
    it("treats a missing clear as not clear", () =>
      expect(decide({ clear: undefined }).action).toBe("wait"));
    it("disables when auto-merge is on and the reviews stop being clear", () => {
      expect(
        decide({ clear: false, autoMergeOn: true, enabledSha: SHA }).action,
      ).toBe("disable");
    });
  });

  describe("queue head", () => {
    it("waits when another PR goes first", () => {
      expect(decide({ queueHead: { number: 9 } })).toMatchObject({
        action: "wait",
        reason: "not queue head: PR #9 goes first (priority, then KAI number)",
      });
    });
    it("disables auto-merge on a PR that stopped being the head (a p0 arrived)", () => {
      expect(
        decide({
          queueHead: { number: 11 },
          autoMergeOn: true,
          enabledSha: SHA,
        }),
      ).toMatchObject({
        action: "disable",
      });
    });
    it("the head moves to a new p0 PR", () => {
      const mk = (number, label, kai) => ({
        number,
        labels: [{ name: "loop" }, { name: label }],
        head: { ref: `loop/KAI-${kai}-x` },
      });
      expect(
        queueHeadOf([mk(10, "priority:p2", 100), mk(11, "priority:p1", 200)])
          .number,
      ).toBe(11);
      expect(
        queueHeadOf([
          mk(10, "priority:p2", 100),
          mk(11, "priority:p1", 200),
          mk(12, "priority:p0", 300),
        ]).number,
      ).toBe(12);
      expect(queueHeadOf([])).toBeNull();
    });
  });

  describe("approval and cap", () => {
    it.each(["priority:p0", "priority:p1"])(
      "%s needs slack approval",
      (label) => {
        expect(decide({ labels: ["loop", label] })).toMatchObject({
          action: "wait",
          key: `needs-approval:${SHA}`,
        });
        expect(decide({ labels: ["loop", label], approved: true }).action).toBe(
          "enable",
        );
      },
    );
    it("no priority label is p1: approval required", () => {
      expect(decide({ labels: ["loop"] }).action).toBe("wait");
    });
    it("two priority labels fail safe to p1", () => {
      expect(
        decide({ labels: ["loop", "priority:p0", "priority:p2"] }).action,
      ).toBe("wait");
    });
    it.each([
      "package.json",
      "package-lock.json",
      "functions/api/x.ts",
      "public/_headers",
    ])("a P2 touching %s needs approval", (f) => {
      expect(decide({ files: [f] }).action).toBe("wait");
      expect(decide({ files: [f], approved: true }).action).toBe("enable");
    });
    it("daily cap boundary: 2 merged enables, exactly 3 waits", () => {
      expect(decide({ stats: { p2MergedToday: 2 } }).action).toBe("enable");
      expect(decide({ stats: { p2MergedToday: 3 } })).toMatchObject({
        action: "wait",
        key: "cap",
      });
      expect(
        decide({ stats: { p2MergedToday: 3 }, config: { dailyCap: 5 } }).action,
      ).toBe("enable");
    });
    it("a slack-approved P2 is never capped", () => {
      expect(
        decide({ stats: { p2MergedToday: 99 }, approved: true }).action,
      ).toBe("enable");
    });
    it("an unknown merged count never counts as zero for the cap", () => {
      for (const stats of [
        {},
        { p2MergedToday: undefined },
        { p2MergedToday: NaN },
      ])
        expect(decide({ stats })).toMatchObject({ action: "wait", key: "cap" });
    });
    it("auto-merge on for a PR promoted to P1 loses it unless approved for this sha", () => {
      const on = { autoMergeOn: true, enabledSha: SHA };
      expect(decide({ ...on, labels: ["loop", "priority:p1"] })).toMatchObject({
        action: "disable",
        key: `disabled-approval:${SHA}`,
      });
      expect(
        decide({ ...on, labels: ["loop", "priority:p1"], approved: true })
          .action,
      ).toBe("wait");
      expect(decide({ ...on, labels: ["loop"] }).action).toBe("disable");
      expect(decide(on).action).toBe("wait");
    });
  });

  describe("a new head sha", () => {
    it("auto-merge on for an older sha is disabled, approval label dropped", () => {
      expect(
        decide({
          pr: pr({ head: { sha: NEW, ref: "loop/KAI-100-thing" } }),
          autoMergeOn: true,
          enabledSha: SHA,
          approved: false,
        }),
      ).toMatchObject({
        action: "disable",
        removeLabel: "slack-approved",
        key: `disabled-new-sha:${NEW}`,
      });
    });
    it("auto-merge enabled by hand (unknown sha) is disabled too", () => {
      expect(decide({ autoMergeOn: true, enabledSha: null }).action).toBe(
        "disable",
      );
    });
    it("auto-merge on for the current sha is left alone", () => {
      expect(decide({ autoMergeOn: true, enabledSha: SHA })).toMatchObject({
        action: "wait",
        reason: "auto-merge already enabled",
      });
    });
    it("an approval for the old sha does not approve the new one", () => {
      // The runner passes approved=false when the stamp is for another sha.
      expect(
        decide({
          labels: ["loop", "priority:p0", "slack-approved"],
          approved: false,
        }).action,
      ).toBe("wait");
    });
  });
});

describe("dataReason", () => {
  it("is null for an ordinary PR", () =>
    expect(dataReason(pr(), ["loop"])).toBeNull());
  it("flags a data/ branch (such a branch is never a loop PR, so it is ignored, not auto-merged)", () => {
    const d = pr({ head: { sha: SHA, ref: "data/KAI-1-x" } });
    expect(dataReason(d, [])).toBe("data/ branch");
    expect(decide({ pr: d }).action).toBe("ignore");
  });
});

describe("loopHandles (the gate skips its Slack message)", () => {
  const input = (o = {}) => ({ ...base(o), files: o.files ?? ["src/a.ts"] });
  it("true for a clear P2 with no soft or hard path while the loop is on", () => {
    expect(loopHandles(input())).toBe(true);
  });
  it.each([
    ["loop off", { enabled: false }],
    ["P1", { labels: ["loop", "priority:p1"] }],
    ["soft path", { files: ["package.json"] }],
    ["hard path", { files: ["supabase/x.sql"] }],
    ["not clear", { clear: false }],
    ["not a loop PR", { labels: ["priority:p2"] }],
  ])("false: %s", (_n, o) => expect(loopHandles(input(o))).toBe(false));
});
