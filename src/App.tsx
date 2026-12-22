import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import {
  lazy,
  Suspense,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
} from "react";
import { AuthProvider } from "./shared/hooks/useAuth";
import Navbar from "./shared/components/layout/Navbar";
import JaLocaleBanner from "./shared/components/layout/JaLocaleBanner";
import Footer from "./shared/components/layout/Footer";
import { StartupSkeleton } from "./shared/components/layout/StartupSkeleton";
import Home from "./features/home/Home";
const PasswordRecoveryPage = lazy(
  () => import("./shared/components/auth/PasswordRecoveryPage"),
);
const Destinations = lazy(() => import("./features/destinations/Destinations"));
import { ErrorBoundary } from "./shared/components/layout/ErrorBoundary";
import { Toaster } from "sonner";

const DestinationDetails = lazy(
  () => import("./features/destinations/DestinationDetails"),
);
const Passport = lazy(() => import("./features/passport/Passport"));
const CompareModal = lazy(
  () => import("./features/compare/components/CompareModal"),
);
const Terms = lazy(() => import("./features/legal/Terms"));
const Privacy = lazy(() => import("./features/legal/Privacy"));
const Cookies = lazy(() => import("./features/legal/Cookies"));
const About = lazy(() => import("./features/legal/About"));
const Contact = lazy(() => import("./features/legal/Contact"));
const Docs = lazy(() => import("./features/legal/Docs"));
const ShortlistPollPage = lazy(
  () => import("./features/compare/ShortlistPollPage"),
);
const SharedTripPage = lazy(() => import("./features/trips/SharedTripPage"));
const MyTrips = lazy(() => import("./features/profile/MyTrips"));

const CollectionsDirectory = lazy(
  () => import("./features/collections/CollectionsDirectory"),
);
const CollectionDetails = lazy(
  () => import("./features/collections/CollectionDetails"),
);

const Settings = lazy(() => import("./features/settings/Settings"));
const Help = lazy(() => import("./features/help/Help"));
const QaDashboard = lazy(() => import("./features/qa/QaDashboard"));
const Compare = lazy(() => import("./features/compare/Compare"));
const JaSeasonGuidePage = lazy(
  () => import("./features/guides/JaSeasonGuidePage"),
);

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-emerald-700 border-t-transparent rounded-full motion-safe:animate-spin" />
    </div>
  );
}

function RouteLoader() {
  const location = useLocation();
  return location.pathname === "/" ? <StartupSkeleton /> : <PageLoader />;
}

/**
 * Locale-boundary sync (KAI-101): Back/Forward crossing the /ja boundary
 * would otherwise blank the app (React Router renders nothing for URLs
 * outside its basename) or leave the rendered locale mismatched with the
 * URL — share previews are crawler-fetched from the URL. This listener lives
 * outside the Router on purpose (the Router tree is unmounted at that
 * point) and navigates the boundary entry onto the locale version of the
 * same page. Only fires on POP — the locale-switch flow (replaceState +
 * reload) emits no popstate.
 */
function LocaleUrlSync() {
  const { locale } = useLocale();
  useEffect(() => {
    const onPop = () => {
      const rawPath = window.location.pathname;
      if (locale === "ja" && !rawPath.startsWith("/ja")) {
        const target = `/ja${rawPath}${window.location.search}${window.location.hash}`;
        // replaceState keeps the popped entry (including React Router's
        // usr/key/idx) and only changes its URL; the reload then renders
        // that entry — same safe pattern as the language switch.
        window.history.replaceState(window.history.state, "", target);
        window.location.reload();
      } else if (locale === "en" && rawPath.startsWith("/ja")) {
        const target = `${rawPath.slice(3) || "/"}${window.location.search}${window.location.hash}`;
        window.history.replaceState(window.history.state, "", target);
        window.location.reload();
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [locale]);
  return null;
}

import { useOpenedOnce } from "./shared/hooks/useOpenedOnce";
import { ModalBoundary } from "@/shared/components/layout/ModalBoundary";
import CompareFloatingBar from "./features/compare/components/CompareFloatingBar";

import { ThemeProvider, useTheme } from "./shared/context/ThemeContext";
import { LocaleProvider, useLocale } from "./shared/context/LocaleContext";
import { TripStoreProvider } from "./shared/hooks/useTripStore";
import { AuthModalProvider } from "./shared/context/AuthModalContext";
import { TripContextProvider } from "./shared/context/TripContext";
import { PreferencesPromptBanner } from "./shared/components/auth/PreferencesPromptBanner";
import { PendingPersistenceResume } from "./shared/components/auth/PendingPersistenceResume";
import { isPasswordRecoveryRoute } from "./shared/services/auth/passwordRecovery";

import BottomNav from "./shared/components/layout/BottomNav";
import AnalyticsConsentBanner from "./shared/components/analytics/AnalyticsConsentBanner";

function AppRoutes() {
  const location = useLocation();
  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteLoader />}>
        <div key={location.pathname} className="animate-route-fade">
          <Routes>
            <Route path="/reset-password" element={<PasswordRecoveryPage />} />
            <Route path="/" element={<Home />} />
            <Route path="/destinations" element={<Destinations />} />
            <Route path="/destinations/:id" element={<DestinationDetails />} />
            <Route path="/collections" element={<CollectionsDirectory />} />
            <Route path="/collections/:slug" element={<CollectionDetails />} />
            <Route path="/guides/:slug" element={<JaSeasonGuidePage />} />
            <Route path="/compare" element={<Compare />} />
            <Route
              path="/favorites"
              element={<Navigate to="/bucket-list" replace />}
            />
            <Route path="/bucket-list" element={<MyTrips />} />
            <Route path="/my-trips" element={<MyTrips />} />
            <Route path="/poll" element={<ShortlistPollPage />} />
            <Route path="/t/:token" element={<SharedTripPage />} />
            <Route path="/passport" element={<Passport />} />
            <Route
              path="/visited-map"
              element={<Navigate to="/passport" replace />}
            />
            <Route
              path="/profile"
              element={<Navigate to="/settings?section=account" replace />}
            />
            <Route path="/settings" element={<Settings />} />
            <Route path="/help" element={<Help />} />
            <Route path="/qa" element={<QaDashboard />} />
            <Route path="/editorial" element={<Navigate to="/qa" replace />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/docs" element={<Docs />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/cookies" element={<Cookies />} />
          </Routes>
        </div>
      </Suspense>
    </ErrorBoundary>
  );
}

function RecoveryShell() {
  return (
    <div className="min-h-screen bg-background pb-[var(--consent-banner-offset,0px)] text-foreground">
      <AnalyticsConsentBanner />
      <main data-app-shell="password-recovery">
        <AppRoutes />
      </main>
    </div>
  );
}

function StandardShell() {
  const { resolvedTheme } = useTheme();
  const toastOffset = {
    bottom:
      "calc(var(--bottom-nav-offset, 0px) + var(--consent-banner-offset, 0px) + 16px)",
  };
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const compareModalMounted = useOpenedOnce(compareModalOpen);
  const compareModalOpenerRef = useRef<HTMLButtonElement | null>(null);
  const mainContentRef = useRef<HTMLElement | null>(null);
  const openCompareModal = (trigger: HTMLButtonElement) => {
    compareModalOpenerRef.current = trigger;
    setCompareModalOpen(true);
  };

  return (
    <>
      <TripContextProvider>
        <AuthModalProvider>
          {/* KAI-419 / KAI-454: reserve space after the footer for both the
              floating bottom nav (--bottom-nav-offset, 0 from md up) and the
              floating analytics consent bar (--consent-banner-offset, 0 once
              a choice is recorded) so footer links always scroll clear. */}
          <div
            data-app-shell="standard"
            className="flex min-h-screen flex-col bg-background pb-[calc(var(--bottom-nav-offset)+var(--consent-banner-offset,0px))] text-foreground"
          >
            <JaLocaleBanner />
            <Navbar />
            <AnalyticsConsentBanner />
            <PreferencesPromptBanner />
            <main ref={mainContentRef} tabIndex={-1} className="flex-grow">
              <AppRoutes />
            </main>
            <Footer />
            <BottomNav />
            <PendingPersistenceResume />
            <CompareFloatingBar onOpenModal={openCompareModal} />
            {compareModalMounted && (
              <ModalBoundary>
                <CompareModal
                  isOpen={compareModalOpen}
                  onClose={() => setCompareModalOpen(false)}
                  opener={compareModalOpenerRef.current}
                  fallbackFocus={mainContentRef.current}
                />
              </ModalBoundary>
            )}
          </div>
          <Toaster
            position="bottom-right"
            theme={resolvedTheme}
            offset={toastOffset}
            mobileOffset={toastOffset}
            toastOptions={{ style: { borderRadius: "var(--radius-control)" } }}
          />
        </AuthModalProvider>
      </TripContextProvider>
    </>
  );
}

function RoutedApp() {
  const location = useLocation();
  const navigation = useNavigationType();
  const screen =
    location.pathname === "/my-trips"
      ? `/my-trips:${new URLSearchParams(location.search).get("tripId") ?? ""}`
      : location.pathname;
  const previousScreen = useRef(screen);
  useLayoutEffect(() => {
    const changed = previousScreen.current !== screen;
    previousScreen.current = screen;
    // Leave history restoration, reloads and fragment navigation to the browser.
    if (changed && navigation !== "POP" && !location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [screen, location.hash, navigation]);
  return isPasswordRecoveryRoute(location.pathname) ? (
    <RecoveryShell />
  ) : (
    <StandardShell />
  );
}

function AppInner() {
  // Locale-prefixed URLs (/ja/...) keep the locale visible to share-preview
  // crawlers; the basename makes every internal link stay on the locale
  // version once the user is on it.
  const basename = window.location.pathname.startsWith("/ja")
    ? "/ja"
    : undefined;

  return (
    <>
      <LocaleUrlSync />
      <Router basename={basename}>
        <RoutedApp />
      </Router>
    </>
  );
}

function App() {
  // KAI-121 (rework): NO app-root catalogue preload. Legal/settings/
  // account/etc. must not fetch the full index. Only routes/features that
  // genuinely require the complete catalogue trigger
  // loadDestinationsIndex() themselves (Home, /destinations, Compare,
  // search-on-demand, recommendation paths).
  return (
    <AuthProvider>
      <ThemeProvider>
        <LocaleProvider>
          <TripStoreProvider>
            <AppInner />
          </TripStoreProvider>
        </LocaleProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
