/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/shared/hooks/useAuth";

export type ThemeMode = "system" | "light" | "dark";

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  resolvedTheme: "light" | "dark";
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "tabimap_theme";
const VALID_THEMES = new Set<ThemeMode>(["system", "light", "dark"]);

function parseThemeMode(value: unknown): ThemeMode | null {
  return typeof value === "string" && VALID_THEMES.has(value as ThemeMode)
    ? (value as ThemeMode)
    : null;
}

function readStoredTheme(): ThemeMode {
  try {
    return parseThemeMode(localStorage.getItem(LOCAL_STORAGE_KEY)) ?? "system";
  } catch {
    return "system";
  }
}

function writeStoredTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, mode);
  } catch {
    // Storage unavailable (private browsing / quota) — keep in-memory state.
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user, updateUserProfile } = useAuth();
  const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);

  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(() => {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  // Sync theme preference from authenticated user profile
  useEffect(() => {
    const userTheme = parseThemeMode(user?.user_metadata?.theme);
    if (userTheme) {
      setThemeState(userTheme);
      writeStoredTheme(userTheme);
    }
  }, [user]);

  // Listen to OS system color scheme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const resolvedTheme: "light" | "dark" =
    theme === "system" ? systemTheme : theme;

  // ThemeProvider is the SINGLE SOURCE OF TRUTH for DOM mutation on document.documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [resolvedTheme]);

  const setTheme = (mode: ThemeMode) => {
    const validated = parseThemeMode(mode) ?? "system";
    setThemeState(validated);
    writeStoredTheme(validated);

    if (user) {
      updateUserProfile({ theme: validated }).catch((err) => {
        console.error("Failed to persist theme mode to profile:", err);
      });
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
