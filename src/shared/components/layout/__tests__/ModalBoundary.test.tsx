// @vitest-environment jsdom
import { act, lazy } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reportError = vi.fn();
vi.mock("@/shared/utils/errorReporter", () => ({ reportError }));
vi.mock("@/shared/utils/chunkLoadRecovery", () => ({
  // Inside the reload cooldown: no reload, the boundary must contain it.
  recoverFromChunkLoadFailure: () => "cooldown",
}));

const { ModalBoundary } = await import("../ModalBoundary");

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  reportError.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  vi.restoreAllMocks();
});

describe("ModalBoundary", () => {
  it("renders the modal once its chunk loads", async () => {
    const Modal = lazy(async () => ({ default: () => <p>modal body</p> }));
    await act(async () => {
      root.render(
        <ModalBoundary>
          <Modal />
        </ModalBoundary>,
      );
    });
    expect(container.textContent).toBe("modal body");
  });

  it("keeps the page alive and reports when the chunk cannot load", async () => {
    const failure = new TypeError(
      "Failed to fetch dynamically imported module: /assets/AuthModal-x.js",
    );
    const Modal = lazy(() => Promise.reject(failure));
    await act(async () => {
      root.render(
        <main>
          <p>page</p>
          <ModalBoundary>
            <Modal />
          </ModalBoundary>
        </main>,
      );
    });
    expect(container.textContent).toBe("page");
    expect(reportError).toHaveBeenCalledWith(failure, "react-boundary");
  });
});
