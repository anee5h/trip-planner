import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PhotoCredit } from "../PhotoCredit";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => (key === "destination.photoCredit" ? "Photo" : key),
  }),
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function render(node: React.ReactNode) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(node));
  return host;
}

describe("PhotoCredit", () => {
  it("leads with the photo's subject when it is an area photo", () => {
    const node = render(
      <PhotoCredit
        credit={{ author: "Asanagi", license: "CC0" }}
        subject="Ginza 4-chome crossing"
      />,
    );
    expect(node.querySelector("[data-photo-credit]")!.textContent).toBe(
      "Photo: Ginza 4-chome crossing · Asanagi · CC0",
    );
  });

  it("credits the author (linked to the source) and the licence (linked to its deed)", () => {
    const node = render(
      <PhotoCredit
        credit={{
          author: "Masoud Akbari",
          license: "CC BY-SA 3.0",
          licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
          sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Peace_park_-_panoramio_(1).jpg",
        }}
      />,
    );
    const p = node.querySelector("[data-photo-credit]")!;
    expect(p.textContent).toBe("Photo: Masoud Akbari · CC BY-SA 3.0");
    const [author, license] = Array.from(p.querySelectorAll("a"));
    expect(author.getAttribute("href")).toBe(
      "https://commons.wikimedia.org/wiki/File:Peace_park_-_panoramio_(1).jpg",
    );
    expect(author.getAttribute("rel")).toBe("noopener noreferrer");
    expect(license.getAttribute("href")).toBe(
      "https://creativecommons.org/licenses/by-sa/3.0/",
    );
    expect(license.getAttribute("rel")).toContain("license");
  });

  it("renders plain text when there are no links, and no separator for a single part", () => {
    const node = render(
      <PhotoCredit credit={{ author: "", license: "Public domain" }} />,
    );
    const p = node.querySelector("[data-photo-credit]")!;
    expect(p.textContent).toBe("Photo: Public domain");
    expect(p.querySelector("a")).toBeNull();
  });
});
