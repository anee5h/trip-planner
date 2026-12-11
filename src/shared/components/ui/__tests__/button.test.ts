import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buttonVariants } from "../button";

describe("Button radius (KAI-468)", () => {
  it("uses the 2px button radius token", () => {
    const config = readFileSync("tailwind.config.js", "utf8");
    expect(config).toMatch(/button:\s*"2px"/);
  });

  it.each(["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm"] as const)(
    "size %s inherits rounded-button with no per-size radius",
    (size) => {
      const classes = buttonVariants({ size });
      expect(classes).toContain("rounded-button");
      // Only the button-group variant may set its own radius.
      expect(
        classes.replace(/in-data-\[slot=button-group\]:rounded-lg/g, ""),
      ).not.toMatch(/(?<![-\w])rounded-(?!button)/);
    },
  );
});
