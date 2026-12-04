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
});
