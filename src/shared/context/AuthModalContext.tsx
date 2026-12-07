import { lazy, useContext, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import { useOpenedOnce } from "@/shared/hooks/useOpenedOnce";
import { ModalBoundary } from "@/shared/components/layout/ModalBoundary";
import { recommendationAnalytics } from "@/shared/services/analytics/RecommendationAnalyticsService";
import {
  discardPendingPersistenceHandoff,
  discardPendingPersistenceIntent,
} from "@/shared/services/auth/PendingPersistenceIntent";
import { hasAuthCallbackError } from "@/shared/services/auth/authRedirect";
import {
  AuthModalContext,
  type AuthModalMode,
  type AuthModalSource,
} from "./authModalContextValue";

export type { AuthModalMode, AuthModalSource } from "./authModalContextValue";

const AuthModal = lazy(() =>
  import("@/shared/components/auth/AuthModal").then((m) => ({
    default: m.AuthModal,
  })),
);

export function AuthModalProvider({ children }: PropsWithChildren) {
  const [callbackFailed, setCallbackFailed] = useState(
    () =>
      typeof window !== "undefined" &&
      ["/", "/ja", "/ja/"].includes(window.location.pathname) &&
      hasAuthCallbackError(window.location),
  );
  const [isOpen, setIsOpen] = useState(callbackFailed);
  const [mode, setMode] = useState<AuthModalMode>("signin");
  const [source, setSource] = useState<AuthModalSource>("auth_modal");
  const [openGeneration, setOpenGeneration] = useState(0);
  const mounted = useOpenedOnce(isOpen);
  const openAuthModal = useMemo(
    () =>
      (
        nextMode: AuthModalMode = "signin",
        nextSource: AuthModalSource = "auth_modal",
      ) => {
        if (nextMode === "signin") recommendationAnalytics.clearPendingSignup();
        setCallbackFailed(false);
        setMode(nextMode);
        setSource(nextSource);
        setOpenGeneration((generation) => generation + 1);
        setIsOpen(true);
      },
    [],
  );

  return (
    <AuthModalContext.Provider value={openAuthModal}>
      {children}
      {mounted && (
        <ModalBoundary>
          <AuthModal
            key={openGeneration}
            isOpen={isOpen}
            initialMode={mode}
            callbackFailed={callbackFailed}
            source={source}
            onClose={() => setIsOpen(false)}
            onCancel={() => {
              discardPendingPersistenceIntent();
              discardPendingPersistenceHandoff();
              setIsOpen(false);
            }}
          />
        </ModalBoundary>
      )}
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const openAuthModal = useContext(AuthModalContext);
  if (!openAuthModal) {
    throw new Error("useAuthModal must be used within AuthModalProvider");
  }
  return { openAuthModal };
}

export function useOptionalAuthModal() {
  const openAuthModal = useContext(AuthModalContext);
  return openAuthModal ? { openAuthModal } : null;
}
