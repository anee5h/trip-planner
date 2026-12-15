import { useState, useEffect, useMemo, useReducer, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/shared/hooks/useAuth";
import { useOptionalAuthModal } from "@/shared/context/useOptionalAuthModal";
import { useTheme } from "@/shared/context/ThemeContext";
import { useLocale } from "@/shared/context/LocaleContext";
import { useTripStore } from "@/shared/hooks/useTripStore";
import { getCityHubsAsDestinations } from "@/shared/services/cityHubs";
import StationInput from "@/shared/components/StationInput";
import {
  UserRound,
  Car,
  Palette,
  Download,
  CheckCircle2,
  ChevronLeft,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Switch } from "@/shared/components/ui/switch";
import { personalizationService } from "@/shared/services/recommendation/PersonalizationService";
import { Button } from "@/shared/components/ui/button";
import { PageHeader } from "@/shared/components/ui/PageHeader";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { SearchableDestinationPicker } from "@/shared/components/ui/SearchableDestinationPicker";
import packageJson from "@/../package.json";
import AnalyticsConsentSetting from "./components/AnalyticsConsentSetting";
import AccountDeletionSection from "./components/AccountDeletionSection";
import { SettingsSectionList } from "./components/SettingsSectionList";
import LineConnection from "./components/LineConnection";
import { lineLoginEnabled } from "@/shared/services/auth/lineLogin";
import { takeAccountDeletionResult } from "@/shared/utils/pendingAccountDeletion";
import type { AccountDeletionResult } from "@/shared/utils/accountDeletion";

type SettingsSection = "account" | "travel" | "appearance" | "privacy" | "data";

const VALID_SETTINGS_SECTIONS = new Set<SettingsSection>([
  "account",
  "travel",
  "appearance",
  "privacy",
  "data",
]);

function parseSettingsSection(raw: string | null): SettingsSection | null {
  return raw && VALID_SETTINGS_SECTIONS.has(raw as SettingsSection)
    ? (raw as SettingsSection)
    : null;
}

const BUDGET_PRESETS = [
  { id: "economy", key: "home.budgets.economy" },
  { id: "standard", key: "home.budgets.standard" },
  { id: "comfortable", key: "home.budgets.comfortable" },
  { id: "luxury", key: "home.budgets.luxury" },
] as const;

import type { CarMode } from "@/shared/utils/carMode";
import {
  DEFAULT_PUBLIC_MODES,
  normalizeTransportPreferences,
  serializeTransportPreferences,
} from "@/shared/utils/transportPreferences";

const ALL_MODES = [
  { id: "train", key: "home.transportModes.train" as const },
  { id: "shinkansen", key: "home.transportModes.shinkansen" as const },
  { id: "bus", key: "home.transportModes.bus" as const },
  { id: "flight", key: "home.transportModes.flight" as const },
  { id: "ferry", key: "home.transportModes.ferry" as const },
];

export default function Settings() {
  const { t } = useTranslation();
  const { user, updateUserProfile, signOut } = useAuth();
  const authModal = useOptionalAuthModal();
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();
  const { savedHomeStation, visited, visitedPrefectures, trips } =
    useTripStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const sectionParam = parseSettingsSection(searchParams.get("section"));
  const returnParam = searchParams.get("return");
  const returnState = (location.state as { returnState?: unknown } | null)
    ?.returnState;

  const [pendingDeletionResult] = useState<Extract<
    AccountDeletionResult,
    { ok: false }
  > | null>(() => {
    const res = takeAccountDeletionResult();
    return res && !res.ok ? res : null;
  });

  const [activeSection, setActiveSection] = useState<SettingsSection>(() => {
    if (pendingDeletionResult) return "data";
    if (sectionParam) return sectionParam;
    return user ? "travel" : "appearance";
  });
  // Mobile opens on the section list; a ?section= link or a pending deletion
  // result goes straight to its section. Desktop always shows a section.
  const [mobileSectionOpen, setMobileSectionOpen] = useState(
    Boolean(sectionParam) || Boolean(pendingDeletionResult),
  );
  const previousSectionParamRef = useRef<SettingsSection | null>(sectionParam);
  // The personalization service is a plain store, so re-render after writes.
  const [, refreshPersonalization] = useReducer((n: number) => n + 1, 0);
  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [baseLocation, setBaseLocation] = useState(
    savedHomeStation || user?.user_metadata?.base_location || "Tokyo Station",
  );
  const initialTransport = normalizeTransportPreferences(
    user?.user_metadata?.preferences,
  );
  const [publicTransport, setPublicTransport] = useState<boolean>(
    initialTransport.publicTransport,
  );
  const [carMode, setCarMode] = useState<CarMode>(initialTransport.carMode);
  const [publicModes, setPublicModes] = useState<string[]>(
    initialTransport.publicModes,
  );
  const [partySize, setPartySize] = useState(
    user?.user_metadata?.preferences?.partySize || 2,
  );
  const [budget, setBudget] = useState(
    user?.user_metadata?.preferences?.budget || "standard",
  );
  const [homeCityId, setHomeCityId] = useState(
    user?.user_metadata?.home_city || "",
  );
  const hydratedHomeCityUserIdRef = useRef<string | null>(user?.id ?? null);
  const [fullName, setFullName] = useState(
    user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? "",
  );
  const [username, setUsername] = useState(user?.user_metadata?.username || "");
  const [defaultLocale, setDefaultLocale] = useState<"en" | "ja">(
    user?.user_metadata?.default_locale === "ja" ? "ja" : locale,
  );
  const [emailNotifications, setEmailNotifications] = useState<boolean>(
    user?.user_metadata?.emailNotifications === true,
  );
  const [emailNotificationsTouched, setEmailNotificationsTouched] =
    useState(false);

  // KAI-132: city-hub options come from the dedicated lightweight
  // metadata source (no lite-catalogue dependency — settings/account
  // routes never fetch destinations-index.lite.json).
  const cityHubs = useMemo(() => getCityHubsAsDestinations(), []);

  useEffect(() => {
    if (sectionParam) {
      setActiveSection(sectionParam);
      // A later ?section= link opens the section on mobile too.
      setMobileSectionOpen(true);
    } else if (previousSectionParamRef.current) {
      // A link back to bare /settings returns mobile to the section list.
      setMobileSectionOpen(false);
    }
    previousSectionParamRef.current = sectionParam;
  }, [sectionParam]);

  useEffect(() => {
    if (savedHomeStation) setBaseLocation(savedHomeStation);
  }, [savedHomeStation]);

  useEffect(() => {
    if (!user) {
      hydratedHomeCityUserIdRef.current = null;
      return;
    }
    if (hydratedHomeCityUserIdRef.current !== user.id) {
      hydratedHomeCityUserIdRef.current = user.id;
      setHomeCityId(user.user_metadata?.home_city || "");
    }
    if (user.user_metadata) {
      setFullName(
        user.user_metadata.full_name ?? user.user_metadata.name ?? "",
      );
      setUsername(user.user_metadata.username || "");
      setDefaultLocale(
        user.user_metadata.default_locale === "ja" ? "ja" : locale,
      );
      setEmailNotifications(user.user_metadata.emailNotifications === true);
      setEmailNotificationsTouched(false);
      if (user.user_metadata.preferences) {
        const normalized = normalizeTransportPreferences(
          user.user_metadata.preferences,
        );
        setPublicTransport(normalized.publicTransport);
        setCarMode(normalized.carMode);
        setPublicModes(normalized.publicModes);
        setPartySize(user.user_metadata.preferences.partySize || 2);
        setBudget(user.user_metadata.preferences.budget || "standard");
      }
    }
  }, [user, locale]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await updateUserProfile({
        full_name: fullName.trim(),
        username: username.trim(),
        base_location: baseLocation,
        home_city: homeCityId,
        default_locale: defaultLocale,
        ...(emailNotificationsTouched ? { emailNotifications } : {}),
        theme,
        preferences: {
          ...serializeTransportPreferences({
            publicTransport,
            carMode,
            publicModes,
          }),
          partySize,
          budget,
          preferences_set: true,
        },
      });

      if (!error) {
        setSaveSuccess(true);
        setIsDirty(false);
        setEmailNotificationsTouched(false);
        toast.success(t("ui.settingsSaved"));

        if (
          returnParam &&
          returnParam.startsWith("/") &&
          !returnParam.startsWith("//")
        ) {
          setTimeout(
            () =>
              navigate(
                returnParam,
                returnState !== undefined ? { state: returnState } : undefined,
              ),
            1000,
          );
        } else {
          setTimeout(() => setSaveSuccess(false), 3000);
        }
      } else {
        toast.error(t("ui.failedSave"));
      }
    } catch (err) {
      console.error(err);
      toast.error(t("ui.failedSave"));
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = <T,>(setter: (v: T) => void, value: T) => {
    setter(value);
    setIsDirty(true);
  };

  const togglePrimaryPublic = () => {
    if (publicTransport) {
      if (carMode === "none") return;
      setPublicTransport(false);
      setIsDirty(true);
      return;
    }
    setPublicTransport(true);
    if (publicModes.length === 0) {
      setPublicModes([...DEFAULT_PUBLIC_MODES]);
    }
    setIsDirty(true);
  };

  const togglePrimaryCar = (target: "rental" | "my_car") => {
    if (carMode === target) {
      if (!publicTransport) return;
      setCarMode("none");
      setIsDirty(true);
      return;
    }
    setCarMode(target);
    setIsDirty(true);
  };

  const togglePublicMode = (mode: string) => {
    if (!publicTransport) {
      setPublicTransport(true);
      setPublicModes((prev) => (prev.includes(mode) ? prev : [...prev, mode]));
      setIsDirty(true);
      return;
    }
    if (publicModes.includes(mode)) {
      const next = publicModes.filter((m) => m !== mode);
      if (next.length === 0) {
        if (carMode === "none") return;
        setPublicTransport(false);
        setIsDirty(true);
        return;
      }
      setPublicModes(next);
      setIsDirty(true);
      return;
    }
    setPublicModes([...publicModes, mode]);
    setIsDirty(true);
  };

  const handleExportData = () => {
    const exportData = {
      app: "Meguruto",
      version: packageJson.version,
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      profile: {
        username:
          user?.user_metadata?.username || user?.user_metadata?.full_name || "",
        email: user?.email || "",
        home_city: user?.user_metadata?.home_city || "",
      },
      preferences: {
        base_location: savedHomeStation || baseLocation,
        publicTransport,
        carMode,
        publicModes,
        partySize,
        budget,
        theme,
      },
      visitedDestinations: visited,
      prefectures: visitedPrefectures,
      trips,
    };

    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "meguruto_travel_data.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    toast.success(t("ui.dataExport"));
  };

  const handleSelectSection = (next: SettingsSection) => {
    setActiveSection(next);
    setMobileSectionOpen(true);
    setSearchParams(
      (prev) => {
        const updated = new URLSearchParams(prev);
        updated.set("section", next);
        return updated;
      },
      { replace: true, state: location.state },
    );
  };

  const sidebarSections = user
    ? [
        { id: "account" as const, label: t("ui.account"), icon: UserRound },
        { id: "travel" as const, label: t("ui.travelPreferences"), icon: Car },
        {
          id: "appearance" as const,
          label: t("ui.appearance"),
          icon: Palette,
        },
        {
          id: "privacy" as const,
          label: t("settings.privacyLink"),
          icon: ShieldCheck,
        },
        { id: "data" as const, label: t("ui.dataExport"), icon: Download },
      ]
    : [
        {
          id: "appearance" as const,
          label: t("ui.appearance"),
          icon: Palette,
        },
        {
          id: "privacy" as const,
          label: t("settings.privacyLink"),
          icon: ShieldCheck,
        },
        { id: "data" as const, label: t("ui.dataExport"), icon: Download },
      ];

  const modeLabels = [
    ...(carMode !== "none" ? [t("home.transportModes.car")] : []),
    ...ALL_MODES.filter((mode) => publicModes.includes(mode.id)).map((mode) =>
      t(mode.key),
    ),
  ];
  const travelSummary = [
    baseLocation,
    modeLabels.length > 2
      ? `${modeLabels.slice(0, 2).join(", ")} +${modeLabels.length - 2}`
      : modeLabels.join(", "),
    String(partySize),
  ]
    .filter(Boolean)
    .join(" · ");
  const sectionSummaries: Record<SettingsSection, string> = {
    account: user?.email ?? "",
    travel: travelSummary,
    appearance: `${
      theme === "dark"
        ? t("settings.themeDark")
        : theme === "light"
          ? t("settings.themeLight")
          : t("settings.themeSystem")
    } · ${locale === "ja" ? t("settings.languageJa") : t("settings.languageEn")}`,
    privacy: t("settings.summaryPrivacy"),
    data: user ? t("settings.summaryData") : t("settings.summaryDataGuest"),
  };
  const sectionListItems = sidebarSections.map((sec) => ({
    ...sec,
    summary: sectionSummaries[sec.id],
  }));

  const isGuestRestrictedSection =
    !user && (activeSection === "account" || activeSection === "travel");

  const needsInitialPreferencesSave =
    Boolean(user) &&
    activeSection === "travel" &&
    user?.user_metadata?.preferences?.preferences_set !== true;

  const btnBase =
    "p-2.5 sm:p-3 min-h-[44px] sm:min-h-[36px] flex items-center justify-center rounded-control text-xs font-bold border transition-all";

  return (
    <div className="container mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 animate-in fade-in duration-200">
      <PageHeader
        title={t("ui.settingsTitle")}
        description={
          user ? t("ui.settingsDescription") : t("ui.settingsDescriptionGuest")
        }
      />

      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Mobile: a list of sections with one-line summaries. */}
        {!mobileSectionOpen && (
          <SettingsSectionList
            items={sectionListItems}
            onOpen={handleSelectSection}
            ariaLabel={t("settings.sectionsLabel")}
            signOutLabel={user ? t("navigation.signOut") : undefined}
            onSignOut={user ? () => void signOut?.() : undefined}
            deleteLabel={user ? t("settings.deleteAccountTitle") : undefined}
            onDelete={user ? () => handleSelectSection("data") : undefined}
          />
        )}

        {/* Desktop: sidebar with the same sections, aligned with Help. */}
        <nav className="hidden w-full lg:col-span-3 lg:flex lg:flex-col lg:gap-1">
          <div
            role="tablist"
            aria-label={t("settings.sectionsLabel")}
            className="flex flex-col gap-1"
          >
            {sidebarSections.map((sec) => {
              const isActive = activeSection === sec.id;
              const Icon = sec.icon;
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={sec.label}
                  title={sec.label}
                  onClick={() => handleSelectSection(sec.id)}
                  className={`flex min-h-11 items-center gap-2.5 rounded-control border px-3 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                    isActive
                      ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                      : "border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main Panel */}
        <div
          className={`w-full lg:col-span-9 ${mobileSectionOpen ? "" : "hidden lg:block"}`}
        >
          <button
            type="button"
            onClick={() => setMobileSectionOpen(false)}
            className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-emerald-300 lg:hidden"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            {t("settings.backToSections")}
          </button>
          {isGuestRestrictedSection && (
            <div
              data-testid="settings-guest-account-prompt"
              className="space-y-4 rounded-card border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {t("settings.guestSignInTitle")}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {t("settings.guestSignInDescription")}
                </p>
              </div>
              {authModal && (
                <Button
                  type="button"
                  onClick={() => authModal.openAuthModal("signin")}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-control text-xs font-bold shadow-md"
                >
                  {t("settings.guestSignInAction")}
                </Button>
              )}
            </div>
          )}

          {activeSection !== "data" &&
            activeSection !== "privacy" &&
            !isGuestRestrictedSection && (
              <form
                onSubmit={handleSave}
                className="space-y-5 rounded-card border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
              >
                {saveSuccess && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {t("ui.settingsSaved")}
                  </div>
                )}

                {/* ── Account ── */}
                {activeSection === "account" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {t("ui.account")}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-300">
                        {t("ui.accountDescription")}
                      </p>
                    </div>

                    {lineLoginEnabled && <LineConnection />}
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {t("settings.fullName")}
                      <input
                        value={fullName}
                        onChange={(e) =>
                          handleFieldChange(setFullName, e.target.value)
                        }
                        placeholder={t("settings.fullNamePlaceholder")}
                        className="mt-2 w-full rounded-control border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-base sm:text-sm text-slate-800 dark:text-white"
                      />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {t("settings.username")}
                      <input
                        value={username}
                        onChange={(e) =>
                          handleFieldChange(setUsername, e.target.value)
                        }
                        placeholder={t("settings.usernamePlaceholder")}
                        className="mt-2 w-full rounded-control border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-base sm:text-sm text-slate-800 dark:text-white"
                      />
                    </label>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {t("ui.chooseCity")}
                        <SearchableDestinationPicker
                          value={homeCityId}
                          onSelect={(d) => {
                            handleFieldChange(setHomeCityId, d.id);
                          }}
                          placeholder={t("ui.chooseCity")}
                          locale={locale}
                          destinations={cityHubs}
                          savedDestinations={[]}
                          recentDestinations={[]}
                          className="mt-2"
                        />
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-300 mt-1">
                        {t("settings.homeCityHelp")}
                      </p>
                    </div>

                    {/* Base location — flattened, no nested card */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        {t("ui.baseLocation")}
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-300 mb-2">
                        {t("settings.baseLocationHelp")}
                      </p>
                      <StationInput
                        embedded={true}
                        allowCurrentLocation={false}
                      />
                    </div>

                    {/* Email picks opt-in (KAI-446) */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        {t("settings.emailPicksTitle")}
                      </p>
                      <label className="flex items-start gap-3 rounded-control border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 px-3.5 py-3 text-sm text-slate-700 dark:text-slate-200">
                        <input
                          type="checkbox"
                          data-testid="settings-email-picks-toggle"
                          checked={emailNotifications}
                          onChange={(e) => {
                            setEmailNotificationsTouched(true);
                            handleFieldChange(
                              setEmailNotifications,
                              e.target.checked,
                            );
                          }}
                          className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                        />
                        <span>
                          <span className="block font-medium text-slate-900 dark:text-white">
                            {t("settings.emailPicksLabel")}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-300">
                            {t("settings.emailPicksHelp")}
                          </span>
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* ── Travel Preferences ── */}
                {activeSection === "travel" && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {t("ui.travelPreferences")}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-300">
                        {t("settings.travelDescription")}
                      </p>
                    </div>

                    <div className="space-y-5">
                      {/* Budget */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                          {t("home.budget")}
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {BUDGET_PRESETS.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => handleFieldChange(setBudget, b.id)}
                              className={`${btnBase} text-center ${
                                budget === b.id
                                  ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                                  : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              {t(b.key)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Primary transport */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
                          {t("settings.primaryTransport")}
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                          {t("settings.primaryTransportHelp")}
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            {
                              id: "public",
                              label: t("home.transportOptions.public"),
                              active: publicTransport,
                              onClick: togglePrimaryPublic,
                            },
                            {
                              id: "rental",
                              label: t("home.transportOptions.rentalCar"),
                              active: carMode === "rental",
                              onClick: () => togglePrimaryCar("rental"),
                            },
                            {
                              id: "my_car",
                              label: t("home.transportOptions.myCar"),
                              active: carMode === "my_car",
                              onClick: () => togglePrimaryCar("my_car"),
                            },
                          ].map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              aria-pressed={m.active}
                              onClick={m.onClick}
                              className={`${btnBase} text-center ${
                                m.active
                                  ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                                  : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Public transport modes */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                          {t("settings.publicTransportModes")}
                        </label>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                          {ALL_MODES.map((tm) => {
                            const active =
                              publicTransport && publicModes.includes(tm.id);
                            return (
                              <button
                                key={tm.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => togglePublicMode(tm.id)}
                                className={`${btnBase} text-center ${
                                  active
                                    ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                {t(tm.key)}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Party size */}
                      <div>
                        <label
                          htmlFor="settings-party-size"
                          className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                        >
                          {t("home.party")}:{" "}
                          {t("home.people_other", { count: partySize })}
                        </label>
                        <input
                          id="settings-party-size"
                          type="range"
                          min={1}
                          max={10}
                          value={partySize}
                          onChange={(e) =>
                            handleFieldChange(
                              setPartySize,
                              parseInt(e.target.value),
                            )
                          }
                          className="w-full accent-emerald-500"
                        />
                      </div>

                      {/* Personalization */}
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-4">
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {t("recommendation.personalization.title")}
                        </h4>

                        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {t("recommendation.personalization.enableLabel")}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-300">
                              {t("recommendation.personalization.enableHelp")}
                            </div>
                          </div>
                          <Switch
                            checked={
                              personalizationService.getSettings().enabled
                            }
                            onCheckedChange={(enabled) => {
                              personalizationService.updateSettings({
                                enabled,
                              });
                              refreshPersonalization();
                            }}
                            aria-label={t(
                              "recommendation.personalization.enableLabel",
                            )}
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                            {t("recommendation.personalization.noveltyLabel")}
                          </label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              {
                                id: "BALANCED",
                                label: t(
                                  "recommendation.personalization.noveltyBalanced",
                                ),
                              },
                              {
                                id: "NOVEL",
                                label: t(
                                  "recommendation.personalization.noveltyNovel",
                                ),
                              },
                              {
                                id: "FAMILIAR",
                                label: t(
                                  "recommendation.personalization.noveltyFamiliar",
                                ),
                              },
                            ].map((nov) => (
                              <button
                                key={nov.id}
                                type="button"
                                onClick={() => {
                                  personalizationService.updateSettings({
                                    novelty: nov.id as any,
                                  });
                                  refreshPersonalization();
                                }}
                                className={`${btnBase} text-center ${
                                  personalizationService.getSettings()
                                    .novelty === nov.id
                                    ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                {nov.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="pt-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              if (
                                window.confirm(
                                  t(
                                    "recommendation.personalization.resetConfirm",
                                  ),
                                )
                              ) {
                                personalizationService.resetSettings();
                                refreshPersonalization();
                                toast.success(
                                  t(
                                    "recommendation.personalization.resetAction",
                                  ),
                                );
                              }
                            }}
                            className="text-xs text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold"
                          >
                            {t("recommendation.personalization.resetAction")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Appearance & Language ── */}
                {activeSection === "appearance" && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {t("ui.appearance")}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-300">
                        {t("settings.appearanceHelp")}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        {t("settings.theme")}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: "system", label: t("settings.themeSystem") },
                          { id: "light", label: t("settings.themeLight") },
                          { id: "dark", label: t("settings.themeDark") },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTheme(opt.id as any)}
                            className={`${btnBase} text-center ${
                              theme === opt.id
                                ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                                : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        {t("ui.defaultLanguage")}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "en", label: t("settings.languageEn") },
                          { id: "ja", label: t("settings.languageJa") },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={async () => {
                              const next = opt.id as "en" | "ja";
                              setDefaultLocale(next);
                              setLocale(next);
                              if (user) {
                                await updateUserProfile({
                                  default_locale: next,
                                });
                              }
                              toast.success(
                                next === "ja"
                                  ? t("settings.languageChangedJa")
                                  : t("settings.languageChangedEn"),
                              );
                            }}
                            className={`${btnBase} text-center ${
                              defaultLocale === opt.id
                                ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
                                : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Save — hidden for appearance (immediate) */}
                {activeSection !== "appearance" && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end">
                    <Button
                      type="submit"
                      disabled={
                        loading || (!isDirty && !needsInitialPreferencesSave)
                      }
                      className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-control text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      {t("ui.save")}
                    </Button>
                  </div>
                )}
              </form>
            )}

          {activeSection === "privacy" && (
            <div
              data-testid="settings-privacy-card"
              className="space-y-3 rounded-card border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <div
                data-testid="settings-privacy-analytics"
                className="space-y-3"
              >
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {t("settings.privacyAnalyticsTitle")}
                </h3>
                <AnalyticsConsentSetting />
              </div>
            </div>
          )}

          {/* ── Data (rendered outside settings <form> so Enter inside deletion
               confirmation never submits unrelated travel/account settings) ── */}
          {activeSection === "data" && (
            <div
              data-testid="settings-data-card"
              className="space-y-6 rounded-card border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <div className="space-y-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t("ui.dataExport")}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    {t("settings.dataHelp")}
                  </p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  {t("settings.dataDescription")}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportData}
                  className="rounded-control text-xs font-bold flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5" />{" "}
                  {t("settings.exportButton")}
                </Button>
              </div>

              <AccountDeletionSection
                initialPendingResult={pendingDeletionResult}
                onDeleted={() => navigate("/", { replace: true })}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
