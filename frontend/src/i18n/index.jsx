import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, setCurrentLanguage, translate } from './core';

/**
 * Lightweight internationalisation: English (default), Kinyarwanda and French.
 * Texts are keyed by their English wording, so a missing translation simply shows English.
 */
export { LANGUAGES, LOCALES, translate, t, tText, currentLanguage, currentLocale } from './core';
const CODES = LANGUAGES.map((l) => l.code);
const STORAGE_KEY = 'smartagri_lang';

const read = () => { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(STORAGE_KEY, v); } catch { /* storage unavailable */ } };

/**
 * Language detection: reads the browser/device language preferences (navigator.languages)
 * and returns 'rw' or 'fr' when one of them is preferred. Used only to SUGGEST a switch:
 * the interface stays in English until the user chooses.
 */
export function detectBrowserLanguage() {
  const prefs = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const p of prefs) {
    const code = String(p || '').toLowerCase().slice(0, 2);
    if (code === 'rw' || code === 'fr') return code;
    if (code === 'en') return null;
  }
  return null;
}

const I18nContext = createContext({ lang: 'en', setLang: () => {}, t: translate, chosen: false });

export function I18nProvider({ children }) {
  const { user, setUser } = useAuth();
  const stored = read();
  const [lang, setLangState] = useState(CODES.includes(stored) ? stored : 'en');
  setCurrentLanguage(lang);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // A logged-in user's saved language follows them across devices.
  useEffect(() => {
    const saved = user?.language;
    if (saved && CODES.includes(saved) && saved !== lang) {
      setCurrentLanguage(saved);
      setLangState(saved);
      write(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.language]);

  const setLang = useCallback((code) => {
    if (!CODES.includes(code)) return;
    setCurrentLanguage(code);
    write(code);
    setLangState(code);
    if (user && user.language !== code) {
      api.patch('/auth/language', { language: code }).then((r) => setUser(r.data)).catch(() => {});
    }
  }, [user, setUser]);

  const value = useMemo(() => ({ lang, setLang, t: translate, chosen: !!read() }), [lang, setLang]);
  // Re-mount the page tree on a language change so every text is re-rendered in the new language.
  return <I18nContext.Provider value={value}><Fragment key={lang}>{children}</Fragment></I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
