/**
 * @vitest-environment jsdom
 */
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { DestinationDetailTabs } from "../DestinationDetailTabs";
import { DestinationDetailStickyBar } from "../DestinationDetailStickyBar";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, o?: { count?: number }) =>
      o?.count !== undefined ? `${key}:${o.count}` : key,
  }),
}));

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "cost", label: "Getting there & cost" },
  { id: "plan", label: "Day plan" },
] as const;

function Harness() {
  const [active, setActive] = useState<(typeof TABS)[number]["id"]>("overview");
  return (
    <DestinationDetailTabs
      tabs={TABS}
      active={active}
      onChange={setActive}
      ariaLabel="Sections"
    />
  );
}

function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(node));
  return host;
}

describe("DestinationDetailTabs", () => {
  it("exposes tab roles with a single tab stop", () => {
    const host = mount(<Harness />);
    const tabs = host.querySelectorAll('[role="tab"]');
    expect(host.querySelector('[role="tablist"]')).not.toBeNull();
    expect(
      Array.from(tabs).map((t) => t.getAttribute("aria-selected")),
    ).toEqual(["true", "false", "false"]);
    expect(Array.from(tabs).map((t) => t.getAttribute("tabindex"))).toEqual([
      "0",
      "-1",
      "-1",
    ]);
  });

  it("moves with arrow keys, wraps, and supports Home and End", () => {
    const host = mount(<Harness />);
    const press = (key: string) =>
      act(() => {
        host.querySelector('[role="tab"][aria-selected="true"]')?.dispatchEvent(
          new KeyboardEvent("keydown", {
            key,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
    const selected = () =>
      host.querySelector('[role="tab"][aria-selected="true"]')?.textContent;
    press("ArrowRight");
    expect(selected()).toBe("Getting there & cost");
    press("End");
    expect(selected()).toBe("Day plan");
    press("ArrowRight");
    expect(selected()).toBe("Overview");
    press("ArrowLeft");
    expect(selected()).toBe("Day plan");
    press("Home");
    expect(selected()).toBe("Overview");
  });
});

describe("DestinationDetailStickyBar", () => {
  const props = {
    top: 64,
    partySize: 2,
    ctaLabel: "Add to itinerary",
    onCta: vi.fn(),
  };

  it("renders nothing until the hero has scrolled away", () => {
    expect(
      mount(<DestinationDetailStickyBar {...props} visible={false} />)
        .innerHTML,
    ).toBe("");
  });

  it("shows travel, cost with a partial mark, and the action", () => {
    const host = mount(
      <DestinationDetailStickyBar
        {...props}
        visible
        travelTime="48 min"
        costRange="~¥8,000–¥19,000"
        costPartial
      />,
    );
    expect(host.textContent).toContain("48 min");
    expect(host.textContent).toContain("~¥8,000–¥19,000");
    expect(host.textContent).toContain("destination.heroFacts.partial");
    act(() => host.querySelector("button")?.click());
    expect(props.onCta).toHaveBeenCalledTimes(1);
  });

  it("leaves out facts that are unknown", () => {
    const host = mount(<DestinationDetailStickyBar {...props} visible />);
    expect(host.textContent).not.toContain("¥");
    expect(host.textContent).toContain("Add to itinerary");
  });
});
