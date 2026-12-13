/**
 * @vitest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { AuthModal } from "../AuthModal";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockSendMagicLink = vi.fn().mockResolvedValue({ error: null });
const mockSignUpWithEmail = vi
  .fn()
  .mockResolvedValue({ data: { user: null }, error: null });

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    signInWithGoogle: vi.fn(),
    signInWithLine: vi.fn(),
    sendMagicLink: mockSendMagicLink,
    signInWithEmail: vi.fn(),
    signUpWithEmail: mockSignUpWithEmail,
    resetPasswordForEmail: vi.fn(),
  }),
}));

vi.mock("@/shared/services/analytics/RecommendationAnalyticsService", () => ({
  recommendationAnalytics: {
    trackSignupStarted: vi.fn(),
    trackSignupDismissed: vi.fn(),
    trackSignupError: vi.fn(),
    markPendingSignup: vi.fn(),
    clearPendingSignup: vi.fn(),
  },
}));

let root: Root | undefined;
let host: HTMLDivElement | undefined;

function renderModal(initialMode: "signin" | "signup") {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <AuthModal
            isOpen={true}
            onClose={vi.fn()}
            initialMode={initialMode}
          />
        </MemoryRouter>
      </I18nextProvider>,
    );
  });
}

beforeEach(async () => {
  mockSendMagicLink.mockClear();
  mockSignUpWithEmail.mockClear();
  await i18n.changeLanguage("en");
});

afterEach(async () => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  await i18n.changeLanguage("en");
});

describe("KAI-446: AuthModal holiday email opt-in checkbox", () => {
  it("renders unchecked by default in signup mode and stays hidden in signin mode", () => {
    renderModal("signin");
    expect(
      document.body.querySelector('[data-testid="auth-email-picks-opt-in"]'),
    ).toBeNull();

    act(() => root?.unmount());
    host?.remove();

    renderModal("signup");
    const checkbox = document.body.querySelector<HTMLInputElement>(
      '[data-testid="auth-email-picks-opt-in"]',
    );
    expect(checkbox).not.toBeNull();
    expect(checkbox!.checked).toBe(false);
  });

  it("passes explicit opt-in metadata on magic-link signup", async () => {
    await i18n.changeLanguage("ja");
    renderModal("signup");

    const emailInput = document.body.querySelector<HTMLInputElement>(
      'input[type="email"]',
    );
    const checkbox = document.body.querySelector<HTMLInputElement>(
      '[data-testid="auth-email-picks-opt-in"]',
    );
    const form = document.body.querySelector("form");

    expect(emailInput).not.toBeNull();
    expect(checkbox).not.toBeNull();
    expect(form).not.toBeNull();

    const valueSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    act(() => {
      valueSetter?.call(emailInput, "traveler@example.com");
      emailInput!.dispatchEvent(new Event("input", { bubbles: true }));
      checkbox!.click();
    });

    await act(async () => {
      form!.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    });

    expect(mockSendMagicLink).toHaveBeenCalledWith(
      "traveler@example.com",
      true,
      { emailNotifications: true, default_locale: "ja" },
    );
  });
});
