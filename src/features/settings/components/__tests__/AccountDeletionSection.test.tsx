/**
 * @vitest-environment jsdom
 */
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string>) => {
      const map: Record<string, string> = {
        "settings.deleteAccountTitle": "Delete account",
        "settings.deleteAccountConfirmPlaceholder": "DELETE",
        "settings.deleteAccountIrreversible": "This action is irreversible.",
        "settings.deleteAccountConfirmAction": "Permanently delete my account",
        "settings.deleteAccountCancel": "Cancel",
        "settings.deleteAccountOauthPrompt":
          "For security, you'll sign in again with {{provider}}. Deletion completes automatically after that.",
        "settings.deleteAccountOauthFailed":
          "Reauthentication failed. Please try again.",
        "settings.deleteAccountMismatch":
          "The account you signed in with does not match the account you started deleting.",
        "settings.deleteAccountNetworkError":
          "We couldn't confirm the result (network error).",
        "settings.deleteAccountPasswordPrompt":
          "Enter your password to confirm deletion.",
        "settings.deleteAccountPasswordLabel": "Enter your password to confirm",
      };
      const value = map[key] ?? key;
      return params
        ? value.replace(
            /\{\{(\w+)\}\}/g,
            (_, name: string) => params[name] ?? "",
          )
        : value;
    },
  }),
}));

const {
  mockUser,
  mockSignOut,
  mockGetSession,
  mockGetUser,
  mockRequestDeletion,
  mockSignInWithOAuth,
} = vi.hoisted(() => ({
  mockUser: {
    id: "u1",
    email: "u@example.com",
    app_metadata: { provider: "email" },
    user_metadata: {},
  },
  mockSignOut: vi.fn().mockResolvedValue({ error: null }),
  mockGetSession: vi.fn(),
  mockGetUser: vi.fn(),
  mockRequestDeletion: vi.fn(),
  mockSignInWithOAuth: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: mockGetSession,
      getUser: mockGetUser,
      signInWithOAuth: mockSignInWithOAuth,
    },
  },
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: mockUser,
    signOut: mockSignOut,
  }),
}));

vi.mock("@/shared/utils/accountDeletion", () => ({
  requestAccountDeletion: mockRequestDeletion,
}));

import AccountDeletionSection from "../AccountDeletionSection";
import { getPendingAccountDeletionIntent } from "@/shared/utils/pendingAccountDeletion";

function invokeClick(element: Element | null) {
  const propsKey = Object.keys(element ?? {}).find((k) =>
    k.startsWith("__reactProps"),
  );
  const props = (element as unknown as Record<string, unknown>)[
    propsKey ?? ""
  ] as { onClick?: (event?: unknown) => void } | undefined;
  return props?.onClick?.({
    preventDefault() {},
    stopPropagation() {},
    currentTarget: element,
  });
}

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const onDeletedMock = vi.fn();

async function openDeletePanel(root: Root) {
  await act(async () => {
    root.render(<AccountDeletionSection onDeleted={onDeletedMock} />);
  });
  const deleteButton = Array.from(document.querySelectorAll("button")).find(
    (b) => b.textContent?.trim() === "Delete account",
  );
  await act(async () => {
    invokeClick(deleteButton ?? null);
  });
}

describe("KAI-44 / KAI-435 Settings AccountDeletionSection", () => {
  let host: HTMLElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    mockUser.app_metadata.provider = "email";
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "session-token", user: mockUser } },
    });
    mockRequestDeletion.mockResolvedValue({ ok: true, deleted: {} });
    onDeletedMock.mockClear();
    mockSignOut.mockClear();
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    window.history.replaceState(null, "", "/");
    vi.clearAllMocks();
  });

  it("renders the account deletion entry point", async () => {
    await act(async () => {
      root.render(<AccountDeletionSection onDeleted={onDeletedMock} />);
    });
    const texts = Array.from(document.querySelectorAll("button")).map((b) =>
      b.textContent?.trim(),
    );
    expect(texts).toContain("Delete account");
  });

  it("requires explicit confirmation after the email link returns", async () => {
    window.history.replaceState(
      null,
      "",
      "/settings?section=data&delete_email=1",
    );
    await act(async () => {
      root.render(<AccountDeletionSection onDeleted={onDeletedMock} />);
    });
    expect(mockRequestDeletion).not.toHaveBeenCalled();

    const typed = document.querySelector<HTMLInputElement>(
      'input[placeholder="DELETE"]',
    );
    setInputValue(typed!, "DELETE");
    const confirm = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent?.includes("Permanently delete my account"),
    );
    await act(async () => {
      invokeClick(confirm ?? null);
    });
    expect(mockRequestDeletion).toHaveBeenCalledWith("session-token", {
      reauthMode: "email_link",
    });
  });

  it("OAuth: ONE destructive continuation — confirm gated by typed DELETE", async () => {
    mockUser.app_metadata.provider = "google";
    await openDeletePanel(root);
    const panel = document.body.textContent ?? "";
    expect(panel).toContain("Deletion completes automatically after that");

    const confirm = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Permanently delete my account"),
    );
    expect(confirm?.hasAttribute("disabled")).toBe(true);
    await act(async () => {
      invokeClick(confirm ?? null);
    });
    expect(mockSignInWithOAuth).not.toHaveBeenCalled();
  });

  it("OAuth: typed DELETE + confirm starts the provider round-trip with an identity-bound intent", async () => {
    mockUser.app_metadata.provider = "google";
    mockSignInWithOAuth.mockResolvedValue({ error: null });
    await openDeletePanel(root);
    const typed = document.querySelector<HTMLInputElement>(
      'input[placeholder="DELETE"]',
    );
    setInputValue(typed!, "DELETE");
    const confirm = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Permanently delete my account"),
    );
    expect(confirm?.hasAttribute("disabled")).toBe(false);
    await act(async () => {
      invokeClick(confirm ?? null);
    });
    expect(mockSignInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "google" }),
    );
    const intent = getPendingAccountDeletionIntent();
    expect(intent).not.toBeNull();
    expect(intent?.userId).toBe("u1");
    expect(intent?.provider).toBe("google");
  });

  it("OAuth: failed provider initiation clears the pending intent", async () => {
    mockUser.app_metadata.provider = "google";
    mockSignInWithOAuth.mockResolvedValue({
      error: new Error("provider down"),
    });
    await openDeletePanel(root);
    const typed = document.querySelector<HTMLInputElement>(
      'input[placeholder="DELETE"]',
    );
    setInputValue(typed!, "DELETE");
    const confirm = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Permanently delete my account"),
    );
    await act(async () => {
      invokeClick(confirm ?? null);
    });
    expect(getPendingAccountDeletionIntent()).toBeNull();
    expect(document.body.textContent ?? "").toContain(
      "Reauthentication failed. Please try again.",
    );
  });

  it("reconciliation: definitive invalid session after network error -> completed", async () => {
    mockRequestDeletion.mockResolvedValue({
      ok: false,
      error: "network_error",
    });
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: Object.assign(new Error("invalid JWT"), { status: 401 }),
    });
    await openDeletePanel(root);
    const typed = document.querySelector<HTMLInputElement>(
      'input[placeholder="DELETE"]',
    );
    setInputValue(typed!, "DELETE");
    const password = document.querySelector<HTMLInputElement>(
      "#delete-account-password",
    );
    setInputValue(password!, "correct-password");
    const confirm = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Permanently delete my account"),
    );
    await act(async () => {
      invokeClick(confirm ?? null);
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(onDeletedMock).toHaveBeenCalledTimes(1);
  });

  it("reconciliation: network/server error during reconciliation -> NOT completed", async () => {
    mockRequestDeletion.mockResolvedValue({
      ok: false,
      error: "network_error",
    });
    mockGetUser.mockRejectedValue(new Error("network down"));
    await openDeletePanel(root);
    const typed = document.querySelector<HTMLInputElement>(
      'input[placeholder="DELETE"]',
    );
    setInputValue(typed!, "DELETE");
    const password = document.querySelector<HTMLInputElement>(
      "#delete-account-password",
    );
    setInputValue(password!, "correct-password");
    const confirm = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Permanently delete my account"),
    );
    await act(async () => {
      invokeClick(confirm ?? null);
    });
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(onDeletedMock).not.toHaveBeenCalled();
    expect(document.body.textContent ?? "").toContain(
      "We couldn't confirm the result (network error).",
    );
  });
});
