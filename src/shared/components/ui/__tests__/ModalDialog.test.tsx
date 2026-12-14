/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ModalDialog from "../ModalDialog";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLDivElement | undefined;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function renderDialog(onClose = vi.fn()) {
  const opener = document.createElement("button");
  opener.type = "button";
  opener.textContent = "Open dialog";
  document.body.appendChild(opener);
  opener.focus();

  act(() => {
    root!.render(
      <ModalDialog
        titleId="dialog-title"
        onClose={onClose}
        className="test-dialog"
      >
        <h2 id="dialog-title">Edit dates</h2>
        <input data-dialog-initial-focus aria-label="Start date" />
        <button type="button">Save</button>
      </ModalDialog>,
    );
  });

  return { opener, onClose };
}

describe("ModalDialog", () => {
  it("moves focus into the dialog and traps Tab navigation", () => {
    const { opener } = renderDialog();
    const dialog = host!.querySelector('[role="dialog"]')!;
    const initial = host!.querySelector<HTMLInputElement>(
      "[data-dialog-initial-focus]",
    )!;
    const save = host!.querySelector<HTMLButtonElement>("button:last-child")!;

    expect(document.activeElement).toBe(initial);

    act(() => {
      save.focus();
      dialog.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
      );
    });
    expect(document.activeElement).toBe(initial);

    act(() => {
      initial.focus();
      dialog.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Tab",
          shiftKey: true,
          bubbles: true,
        }),
      );
    });
    expect(document.activeElement).toBe(save);

    expect(opener).not.toBe(document.activeElement);
  });

  it("leaves composition, consumed keys and an overlaid search alone", () => {
    const { opener, onClose } = renderDialog();
    const input = host!.querySelector("input")!;
    const options = { key: "Escape", bubbles: true, cancelable: true };
    input.dispatchEvent(
      new KeyboardEvent("keydown", { ...options, isComposing: true }),
    );
    const consumed = new KeyboardEvent("keydown", options);
    consumed.preventDefault();
    input.dispatchEvent(consumed);
    const search = document.createElement("input");
    document.body.appendChild(search);
    search.focus();
    search.dispatchEvent(new KeyboardEvent("keydown", options));
    expect(onClose).not.toHaveBeenCalled();
    search.remove();
    opener.remove();
  });

  it("recovers body focus only when the picker is the sole modal", () => {
    const { opener, onClose } = renderDialog();
    const input = host!.querySelector("input")!;
    input.blur();
    const overlay = document.createElement("div");
    overlay.setAttribute("aria-modal", "true");
    document.body.appendChild(overlay);
    const press = (key: string) =>
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
    press("Escape");
    expect(onClose).not.toHaveBeenCalled();
    overlay.remove();
    press("Tab");
    expect(document.activeElement).toBe(input);
    input.blur();
    press("Escape");
    expect(onClose).toHaveBeenCalledTimes(1);
    opener.remove();
  });

  it("closes on Escape and returns focus to the opener", () => {
    const { opener, onClose } = renderDialog();

    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => root!.unmount());
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("uses an explicit opener when the triggering menu item unmounts", () => {
    const opener = document.createElement("button");
    opener.type = "button";
    document.body.appendChild(opener);

    const onClose = vi.fn();
    act(() => {
      root!.render(
        <ModalDialog titleId="dialog-title" onClose={onClose} opener={opener}>
          <h2 id="dialog-title">Rename</h2>
          <input data-dialog-initial-focus aria-label="Trip title" />
        </ModalDialog>,
      );
    });

    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => root!.unmount());
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
