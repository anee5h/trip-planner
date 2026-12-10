/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { ProvenanceBadge, provenanceTierFor } from "../ProvenanceBadge";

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

describe("provenanceTierFor", () => {
  it("maps quality and completeness to a tier", () => {
    expect(provenanceTierFor("verified")).toBe("verified");
    expect(provenanceTierFor("estimated")).toBe("estimated");
    expect(provenanceTierFor("rough")).toBe("estimated");
    expect(provenanceTierFor("verified", true)).toBe("partial");
  });

  it("returns no tier for a missing quality, never a default", () => {
    expect(provenanceTierFor(undefined)).toBeUndefined();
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

  it("is plain text when there is nothing to explain", () => {
    const host = mount(<ProvenanceBadge tier="estimated" />);
    expect(host.querySelector("button")).toBeNull();
    expect(
      host.querySelector('[data-evidence-state="estimated"]'),
    ).not.toBeNull();
  });
});
