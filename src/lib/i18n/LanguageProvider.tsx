"use client";

import { createContext, useContext, useState, useCallback, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE_NAME, normalizeLocale, pick as pickText, type Locale } from "./translations";

interface LanguageContextValue {
  locale: Locale;
  isBn: boolean;
  isSwitching: boolean;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  pick: (en: string, bn: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  isBn: false,
  isSwitching: false,
  setLocale: () => {},
  toggleLocale: () => {},
  pick: (en) => en,
});

function readCookieLocale(): Locale | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${LANG_COOKIE_NAME}=`));
  if (!match) return null;
  const val = match.split("=")[1];
  return normalizeLocale(val);
}

export function LanguageProvider({
  initialLocale = "en",
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [isSwitching, startTransition] = useTransition();

  // Sync cookie -> client state once on mount if a static route prerendered with "en"
  useEffect(() => {
    const cookieLocale = readCookieLocale();
    if (cookieLocale && cookieLocale !== locale) {
      setLocaleState(cookieLocale);
      document.documentElement.lang = cookieLocale;
    } else {
      document.documentElement.lang = locale;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      const normalized = normalizeLocale(next);
      if (normalized === locale) return;

      setLocaleState(normalized);
      if (typeof document !== "undefined") {
        document.cookie = `${LANG_COOKIE_NAME}=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = normalized;
      }

      // Refresh Server Components seamlessly so public pages, footer, notices, and layouts update immediately
      startTransition(() => {
        router.refresh();
      });
    },
    [locale, router]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "bn" : "en");
  }, [locale, setLocale]);

  const pick = useCallback(
    (en: string, bn: string) => pickText(locale, en, bn),
    [locale]
  );

  return (
    <LanguageContext.Provider
      value={{
        locale,
        isBn: locale === "bn",
        isSwitching,
        setLocale,
        toggleLocale,
        pick,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
