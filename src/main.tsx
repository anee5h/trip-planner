import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { installGlobalErrorHandlers } from "./shared/utils/errorReporter";
import { installChunkLoadRecovery } from "./shared/utils/chunkLoadRecovery";
import { loadJapanese, resolveInitialLanguage } from "./i18n";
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

const root = createRoot(document.getElementById("root")!);
const render = () =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

// /ja pages need their strings before first paint. If that chunk fails to load,
// render anyway: missing keys fall back to English instead of a blank page.
if (resolveInitialLanguage() === "ja") {
  void loadJapanese().then(render, render);
} else {
  render();
}
