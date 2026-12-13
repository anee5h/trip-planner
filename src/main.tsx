import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { i18nReady } from "./i18n";
import { installGlobalErrorHandlers } from "./shared/utils/errorReporter";
import { installChunkLoadRecovery } from "./shared/utils/chunkLoadRecovery";
import { initializeGoogleAnalytics } from "./shared/services/analytics/GoogleAnalyticsLoader";

// KAI-46: capture unhandled errors and unhandled rejections before the app
// boots so no first-paint crash is lost.
installChunkLoadRecovery();
installGlobalErrorHandlers();
initializeGoogleAnalytics();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error: unknown) => {
        console.error("Meguruto service worker registration failed", error);
      });
  });
}

void i18nReady.finally(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
