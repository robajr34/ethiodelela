"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useSyncExternalStore,
} from "react";
import { STORAGE_KEYS, SUPPORTED_LANGUAGES } from "@/constants/app.constants";
import { getTranslation } from "@/constants/translations";

export const LanguageContext = createContext(null);

const VALID_LANGUAGES = new Set(Object.values(SUPPORTED_LANGUAGES));
const LANG_EVENT = "ethiodelala:language-change";

const subscribeLanguage = (callback) => {
  const onStorage = (event) => {
    if (event.key === STORAGE_KEYS.LANGUAGE) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(LANG_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LANG_EVENT, onCustom);
  };
};

const getLanguageSnapshot = () => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    return VALID_LANGUAGES.has(stored) ? stored : SUPPORTED_LANGUAGES.EN;
  } catch {
    return SUPPORTED_LANGUAGES.EN;
  }
};

const getServerLanguageSnapshot = () => SUPPORTED_LANGUAGES.EN;

export function LanguageProvider({ children }) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((nextLanguage) => {
    if (!VALID_LANGUAGES.has(nextLanguage)) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.LANGUAGE, nextLanguage);
    } catch {
      // Ignore storage access errors
    }
    window.dispatchEvent(new Event(LANG_EVENT));
  }, []);

  const t = useCallback(
    (key, fallback) => getTranslation(language, key, fallback),
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
