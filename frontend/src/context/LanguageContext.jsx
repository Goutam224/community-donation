import React, { createContext, useContext, useState, useEffect } from "react";
import enTranslations from "../locales/en.json";
import hiTranslations from "../locales/hi.json";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "hi", label: "हिंदी", shortLabel: "हिंदी" },
  // Extensibility: To add a new language in the future:
  // 1. Create frontend/src/locales/<lang_code>.json
  // 2. Import it and add { code: "<lang_code>", label: "<Language Name>", shortLabel: "<Short>" }
];

const localeCatalog = {
  en: enTranslations,
  hi: hiTranslations,
};

export const LanguageContext = createContext();

const getNested = (obj, path) => {
  if (!obj || !path) return null;
  const keys = path.split(".");
  let current = obj;
  for (const k of keys) {
    if (current && typeof current === "object" && k in current) {
      current = current[k];
    } else {
      return null;
    }
  }
  return current;
};

export default function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem("app_language") || "en";
  });

  useEffect(() => {
    localStorage.setItem("app_language", language);
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === "en" ? "hi" : "en"));
  };

  const changeLanguage = (langCode) => {
    if (localeCatalog[langCode]) {
      setLanguage(langCode);
    }
  };

  const t = (key, fallback = "") => {
    if (!key) return fallback || "";
    
    // 1. Check in active language
    const currentBundle = localeCatalog[language] || localeCatalog["en"];
    const val = getNested(currentBundle, key);
    if (val !== null && val !== undefined && typeof val !== "object") return String(val);

    // 2. Fallback to English bundle
    const enVal = getNested(localeCatalog["en"], key);
    if (enVal !== null && enVal !== undefined && typeof enVal !== "object") return String(enVal);

    return typeof fallback === "string" ? fallback : (key || "");
  };

  const activeLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage: changeLanguage,
        toggleLanguage,
        t,
        isHindi: language === "hi",
        supportedLanguages: SUPPORTED_LANGUAGES,
        currentLanguage: activeLangObj,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
