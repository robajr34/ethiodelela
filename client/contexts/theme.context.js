"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useSyncExternalStore,
} from "react";
import { STORAGE_KEYS, THEME_OPTIONS } from "@/constants/app.constants";

export const ThemeContext = createContext(null);

const VALID_THEMES = new Set(Object.values(THEME_OPTIONS));
const THEME_EVENT = "ethiodelala:theme-change";

const subscribeTheme = (callback) => {
  const onStorage = (event) => {
    if (event.key === STORAGE_KEYS.THEME) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, onCustom);

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onCustom);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, onCustom);
    media.removeEventListener("change", onCustom);
  };
};

const getThemeSnapshot = () => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.THEME);
    return VALID_THEMES.has(stored) ? stored : THEME_OPTIONS.SYSTEM;
  } catch {
    return THEME_OPTIONS.SYSTEM;
  }
};

const getServerThemeSnapshot = () => THEME_OPTIONS.LIGHT;

const resolveIsDark = (theme) => {
  if (theme === THEME_OPTIONS.DARK) return true;
  if (theme === THEME_OPTIONS.LIGHT) return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    const isDark = resolveIsDark(theme);
    document.documentElement.classList.toggle("dark", isDark);
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    if (!VALID_THEMES.has(nextTheme)) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, nextTheme);
    } catch {
      // Ignore storage quota/access errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
