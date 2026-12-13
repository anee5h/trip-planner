import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { cn } from "@/shared/utils/utils";
import { buttonVariants } from "../button";

describe("Shared control corners (KAI-496)", () => {
  it("sets the shared control radius without overriding local shapes", () => {
    const config = readFileSync("tailwind.config.js", "utf8");
    expect(config).toContain('control: "var(--radius-control)"');
    const css = readFileSync("src/index.css", "utf8");
    expect(css).toContain("--radius-control: 10px");
    expect(css).not.toContain('[class*="rounded-');
  });

  it.each(["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm"] as const)(
    "size %s inherits rounded-control with no per-size radius",
    (size) => {
      const classes = buttonVariants({ size });
      expect(classes).toContain("rounded-control");
      // Only the button-group variant may set its own radius.
      expect(
        classes.replace(/in-data-\[slot=button-group\]:rounded-lg/g, ""),
      ).not.toMatch(/(?<![-\w])rounded-(?!control)/);
    },
  );

  it.each(["rounded-full", "rounded-card", "rounded-none", "rounded-xl"])(
    "respects an explicit %s override",
    (shape) => {
      const classes = cn(buttonVariants(), shape).split(" ");
      expect(classes).toContain(shape);
      expect(classes).not.toContain("rounded-control");
    },
  );

  it.each(["input", "select"])("uses the shared radius for %s", (name) => {
    expect(
      readFileSync(`src/shared/components/ui/${name}.tsx`, "utf8"),
    ).toContain("rounded-control");
  });
});
