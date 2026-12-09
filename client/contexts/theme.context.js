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

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, onCustom);
  };
};

const getThemeSnapshot = () => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.THEME);
    return VALID_THEMES.has(stored) ? stored : THEME_OPTIONS.LIGHT;
  } catch {
    return THEME_OPTIONS.LIGHT;
  }
};

const getServerThemeSnapshot = () => THEME_OPTIONS.LIGHT;

export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  useEffect(() => {
    const isDark = theme === THEME_OPTIONS.DARK;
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

  const toggleTheme = useCallback(() => {
    const nextTheme =
      theme === THEME_OPTIONS.DARK ? THEME_OPTIONS.LIGHT : THEME_OPTIONS.DARK;
    setTheme(nextTheme);
  }, [setTheme, theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
