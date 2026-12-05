import { describe, expect, it } from "vitest";
import { findProblems } from "../check-workflow-safety.mjs";

const wf = (on, steps) => `on:\n  ${on}:\njobs:\n  j:\n    steps:\n${steps}\n`;

describe("check-workflow-safety", () => {
  it("accepts secrets passed through env", () => {
    const steps = `      - env:\n          T: \${{ secrets.T }}\n        run: |\n          echo "$T" | wc -c`;
    expect(findProblems(wf("push", steps))).toEqual([]);
  });
  it("rejects a secret inside a multi-line run block", () => {
    const steps = `      - run: |\n          curl -H "x: \${{ secrets.T }}" u`;
    expect(findProblems(wf("push", steps))).toHaveLength(1);
  });
  it("rejects a secret in a one-line run", () => {
    expect(
      findProblems(wf("push", `      - run: echo \${{ secrets.T }}`)),
    ).toHaveLength(1);
  });
  it("does not flag a secret in with: after a run block ends", () => {
    const steps = `      - run: echo hi\n      - uses: a/b\n        with:\n          t: \${{ secrets.T }}`;
    expect(findProblems(wf("push", steps))).toEqual([]);
  });
  it("rejects PR head checkout under pull_request_target", () => {
    const steps = `      - uses: actions/checkout@v4\n        with:\n          ref: \${{ github.event.pull_request.head.sha }}`;
    expect(findProblems(wf("pull_request_target", steps))).toHaveLength(1);
  });
  it("allows PR head checkout under plain pull_request", () => {
    const steps = `      - uses: actions/checkout@v4\n        with:\n          ref: \${{ github.event.pull_request.head.sha }}`;
    expect(findProblems(wf("pull_request", steps))).toEqual([]);
  });

  const head = `\n      - uses: actions/checkout@v4\n        with:\n          ref: \${{ github.event.pull_request.head.sha }}`;
  const job = `jobs:\n  j:\n    steps:${head}\n`;
  it.each([
    ["scalar", "on: pull_request_target\n"],
    ["flow list", "on: [push, pull_request_target]\n"],
    ["block list", "on:\n  - push\n  - workflow_run\n"],
  ])("rejects PR head checkout under pull_request_target as %s", (_n, on) => {
    expect(findProblems(on + job)).toHaveLength(1);
  });
  it("ignores an event name that only appears in a comment", () => {
    expect(findProblems("on: push # not pull_request_target\n" + job)).toEqual(
      [],
    );
  });
  it.each(["secrets['T']", "secrets [ 'T' ]", "github.token"])(
    "rejects %s in run text but accepts it in env",
    (expr) => {
      const run = `jobs:\n  j:\n    steps:\n      - run: echo \${{ ${expr} }}\n`;
      expect(findProblems(run)).toHaveLength(1);
      const env = `jobs:\n  j:\n    steps:\n      - env:\n          T: \${{ ${expr} }}\n        run: echo "$T"\n`;
      expect(findProblems(env)).toEqual([]);
    },
  );
  it("ignores a comment on a block-scalar run header", () => {
    const steps = `      - run: | # gets \${{ secrets.T }} via env\n          echo hi`;
    expect(findProblems(wf("push", steps))).toEqual([]);
  });
  it("still rejects a secret on the line after a commented run header", () => {
    const steps = `      - run: | # note\n          echo \${{ secrets.T }}`;
    expect(findProblems(wf("push", steps))).toHaveLength(1);
  });
  it("rejects PR head checkout when `on:` comes after `jobs:`", () => {
    expect(findProblems(job + "on: pull_request_target\n")).toHaveLength(1);
  });
  it("rejects PR head checkout when keys are quoted", () => {
    const quoted = `"on": pull_request_target\n"jobs":\n  j:\n    steps:${head}\n`;
    expect(findProblems(quoted)).toHaveLength(1);
  });
});
