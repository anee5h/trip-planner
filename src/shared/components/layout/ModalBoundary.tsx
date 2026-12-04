import { Suspense, type ReactNode } from "react";
import { ErrorBoundary } from "./ErrorBoundary";

/**
 * Wraps a lazy modal: renders nothing while its chunk loads, and if the chunk
 * cannot load (after the one-time reload in chunkLoadRecovery), reports the
 * error and renders nothing instead of taking the whole app down.
 */
export function ModalBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>{children}</Suspense>
    </ErrorBoundary>
  );
}
