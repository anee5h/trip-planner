/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Compass, HelpCircle, Settings, User } from "lucide-react";
import type { SearchDocument, SearchGroup } from "../types";
import { MobileSearchEmptyState } from "../MobileSearchEmptyState";

const testGlobals = globalThis as unknown as {
  IS_REACT_ACT_ENVIRONMENT: boolean;
};
testGlobals.IS_REACT_ACT_ENVIRONMENT = true;

function doc(
  id: string,
  title: string,
  type: SearchDocument["type"],
  extra: Partial<SearchDocument> = {},
): SearchDocument {
  return {
    id,
    title,
    subtitle: "subtitle",
    type,
    url: `/${id}`,
    keywords: [],
    ...extra,
  };
}

const destination = doc("dest-kyoto", "Kyoto", "destination");
const collection = doc(
  "col-original-12-castles",
  "Original 12 Surviving Castles",
  "collection",
);
const passport = doc("action-passport", "Go to Passport", "navigation", {
  icon: Compass,
});
const settings = doc("action-settings", "Go to Settings", "navigation", {
  icon: Settings,
});
const profile = doc("action-profile", "Go to Profile", "navigation", {
  icon: User,
});
const help = doc("action-help", "Go to Help Center", "navigation", {
  icon: HelpCircle,
});

const groups: SearchGroup[] = [
  {
    type: "destination",
    label: "Popular Destinations",
    items: [destination],
  },
  {
    type: "collection",
    label: "Featured Collections",
    items: [collection],
  },
  {
    type: "navigation",
    label: "Navigation & Actions",
    items: [passport, settings, profile, help],
  },
];

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function renderEmptyState(onSelect = vi.fn()) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <MobileSearchEmptyState groups={groups} onSelect={onSelect} />,
    );
  });
  return { host, onSelect };
}

describe("MobileSearchEmptyState", () => {
  it("renders popular destination chips, collection rows and action tiles", () => {
    const { host } = renderEmptyState();

    expect(host.textContent).toContain("Popular Destinations");
    expect(host.textContent).toContain("Featured Collections");
    expect(host.textContent).toContain("Navigation & Actions");
    expect(host.textContent).toContain("Kyoto");
    expect(host.textContent).toContain("Original 12 Surviving Castles");
    // Action tiles show short labels rather than command-palette phrasing.
    for (const label of ["Passport", "Settings", "Profile", "Help Center"]) {
      expect(
        Array.from(host.querySelectorAll("button")).some(
          (button) => button.textContent === label,
        ),
      ).toBe(true);
    }
  });

  it("selects the clicked destination chip", () => {
    const { host, onSelect } = renderEmptyState();
    const chip = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent === "Kyoto",
    );
    act(() => chip?.click());
    expect(onSelect).toHaveBeenCalledWith(destination);
  });

  it("selects collections and actions", () => {
    const { host, onSelect } = renderEmptyState();
    const collectionRow = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent?.includes("Original 12 Surviving Castles"),
    );
    const passportTile = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent === "Passport",
    );
    act(() => collectionRow?.click());
    act(() => passportTile?.click());
    expect(onSelect).toHaveBeenNthCalledWith(1, collection);
    expect(onSelect).toHaveBeenNthCalledWith(2, passport);
  });

  it("renders nothing when no suggestion groups exist", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(<MobileSearchEmptyState groups={[]} onSelect={vi.fn()} />);
    });
    expect(host.textContent).toBe("");
  });
});
