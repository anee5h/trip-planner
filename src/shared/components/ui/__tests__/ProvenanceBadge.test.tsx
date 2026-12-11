/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { ProvenanceBadge, provenanceTiersFor } from "../ProvenanceBadge";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  act(() => createRoot(host).render(node));
  return host;
}

describe("provenanceTiersFor", () => {
  it("maps quality and completeness to the tiers to show", () => {
    expect(provenanceTiersFor("verified")).toEqual(["verified"]);
    expect(provenanceTiersFor("estimated")).toEqual(["estimated"]);
    expect(provenanceTiersFor("rough")).toEqual(["estimated"]);
  });

  it("keeps the estimate marker when the total is also partial", () => {
    expect(provenanceTiersFor("rough", true)).toEqual(["estimated", "partial"]);
    expect(provenanceTiersFor("estimated", true)).toEqual([
      "estimated",
      "partial",
    ]);
  });

  it("never calls a partial total verified", () => {
    expect(provenanceTiersFor("verified", true)).toEqual(["partial"]);
  });

  it("shows no tier for a missing quality, never a default", () => {
    expect(provenanceTiersFor(undefined)).toEqual([]);
  });
});

describe("ProvenanceBadge", () => {
  it("marks verified with a check", () => {
    const host = mount(<ProvenanceBadge tier="verified" />);
    expect(
      host.querySelector('[data-evidence-state="verified"]'),
    ).not.toBeNull();
    expect(host.textContent).toContain("✓");
  });

  it("names what a partial total leaves out", () => {
    const host = mount(
      <ProvenanceBadge tier="partial" detail="Missing: ferry fare" />,
    );
    expect(host.textContent).toContain("ui.evidenceStates.partial");
    expect(host.textContent).toContain("Missing: ferry fare");
  });

  it("explains an estimate on tap without following a parent link", () => {
    const onLink = vi.fn();
    const host = mount(
      <a href="#card" onClick={onLink}>
        <ProvenanceBadge tier="estimated" explain="Typical fares." />
      </a>,
    );
    const button = host.querySelector("button");
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    expect(host.textContent).not.toContain("Typical fares.");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    act(() => {
      button?.dispatchEvent(click);
    });
    expect(click.defaultPrevented).toBe(true);
    expect(onLink).not.toHaveBeenCalled();
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    expect(host.textContent).toContain("Typical fares.");
  });

  it("lets an open explanation take the full row so it can wrap", () => {
    const host = mount(
      <ProvenanceBadge tier="estimated" explain="Typical fares." />,
    );
    const wrapper = host.firstElementChild as HTMLElement;
    expect(wrapper.className).toContain("shrink-0");
    act(() => host.querySelector("button")?.click());
    expect(wrapper.className).toContain("w-full");
    expect(wrapper.className).not.toContain("shrink-0");
  });

  it("is plain text when there is nothing to explain", () => {
    const host = mount(<ProvenanceBadge tier="estimated" />);
    expect(host.querySelector("button")).toBeNull();
    expect(
      host.querySelector('[data-evidence-state="estimated"]'),
    ).not.toBeNull();
  });
});

describe("partial badge width", () => {
  it("wraps a long qualifier inside its row instead of clipping", () => {
    const host = mount(
      <ProvenanceBadge
        tier="partial"
        label="Partial estimate — origin travel cost unavailable"
      />,
    );
    const badge = host.querySelector('[data-evidence-state="partial"]')!;
    expect(badge.className).toContain("min-w-0");
    expect(badge.className).toContain("max-w-full");
    expect(badge.className).not.toContain("shrink-0");
  });
});
