"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_LANG, DICT, LANG_EVENT, LANG_STORAGE_KEY, type DictKey, type Lang } from "./dictionary";

import {isCoreLanguage,type CoreLanguage} from "./africaLanguages";
import {AFRICA_CORE} from "./africaCore";
export type { Lang, DictKey } from "./dictionary";

type Vars = Record<string, string | number>;
type Ctx = {
  lang: Lang;
  displayLanguage:CoreLanguage;
  setDisplayLanguage:(value:CoreLanguage)=>void;
  setLang: (lang: Lang) => void;
  t: (key: DictKey, vars?: Vars) => string;
  locale: string;
  formatDate: (value: string | number | Date | null | undefined, opts?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, opts?: Intl.NumberFormatOptions) => string;
  formatCurrency: (value: number, currency?: string) => string;
};

function readStoredLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === "en" ? "en" : "fr";
  } catch {
    return DEFAULT_LANG;
  }
}

function interpolate(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => (name in vars ? String(vars[name]) : `{${name}}`));
}

function translate(lang: Lang, key: DictKey, vars?: Vars) {
  const text = DICT[lang][key] ?? DICT[DEFAULT_LANG][key] ?? key;
  return interpolate(text, vars);
}

/** Traduction hors composant React (ex. messages d’erreur d’un helper). */
export function tStatic(lang: Lang, key: DictKey, vars?: Vars) {
  return translate(lang, key, vars);
}

const I18nContext = createContext<Ctx | null>(null);

/**
 * Fournisseur unique de langue. Il remplace l’ancien LanguageSync :
 *  - lit la langue choisie à l’accueil (`jobly-lang`) ;
 *  - synchronise <html lang> et data-lang (utilisés par la voix de J’IA) ;
 *  - se met à jour immédiatement quand la langue change (événement `jobly:lang`,
 *    autre onglet via `storage`), sans rechargement ni retour à la langue par défaut.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);
  const [displayOverride,setDisplayOverride]=useState<CoreLanguage|null>(null);
  const displayLanguage=displayOverride??lang;
  const setDisplayLanguage=useCallback((next:CoreLanguage)=>{if(!isCoreLanguage(next))return;setDisplayOverride(next);try{window.localStorage.setItem("jobly-display-language",next);if(next==="fr"||next==="en"){window.localStorage.setItem(LANG_STORAGE_KEY,next);window.dispatchEvent(new Event(LANG_EVENT));}}catch{};if(next==="fr"||next==="en")setLangState(next);},[]);
  useEffect(()=>{const sync=()=>{try{const saved=window.localStorage.getItem("jobly-display-language");setDisplayOverride(isCoreLanguage(saved)?saved:null);}catch{}};sync();window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);},[]);
  useEffect(()=>{document.documentElement.setAttribute("lang",displayLanguage);document.documentElement.setAttribute("data-lang",lang);},[displayLanguage,lang]);

  const apply = useCallback((next: Lang) => {
    setLangState(next);
    // The single effect above owns document language; do not overwrite the display override here.
  }, []);

  useEffect(() => {
    apply(readStoredLang());
    const onChange = () => apply(readStoredLang());
    window.addEventListener(LANG_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(LANG_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [apply]);

  const setLang = useCallback((next: Lang) => {
    try { window.localStorage.setItem(LANG_STORAGE_KEY, next);window.localStorage.removeItem("jobly-display-language"); } catch {}
    setDisplayOverride(null);
    apply(next);
    window.dispatchEvent(new Event(LANG_EVENT));
  }, [apply]);

  const value = useMemo<Ctx>(() => {
    const locale = displayLanguage==="fr"?"fr-FR":displayLanguage==="en"?"en-GB":displayLanguage;
    return {
      lang,
      displayLanguage,setDisplayLanguage,
      setLang,
      locale,
      t: (key, vars) => {return displayLanguage==="fr"||displayLanguage==="en"?translate(displayLanguage,key,vars):interpolate(AFRICA_CORE[displayLanguage][key],vars);},
      formatDate: (input, opts) => {
        if (input === null || input === undefined || input === "") return "—";
        const d = input instanceof Date ? input : new Date(input);
        if (Number.isNaN(d.getTime())) return "—";
        return new Intl.DateTimeFormat(locale, opts ?? { day: "2-digit", month: "short", year: "numeric" }).format(d);
      },
      formatNumber: (n, opts) => new Intl.NumberFormat(locale, opts).format(n),
      formatCurrency: (n, currency = "XAF") =>
        new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(n),
    };
  }, [lang, setLang,displayLanguage,setDisplayLanguage]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

const FALLBACK: Ctx = {
  lang: DEFAULT_LANG,
  displayLanguage:DEFAULT_LANG,setDisplayLanguage:()=>{},
  setLang: () => {},
  locale: "fr-FR",
  t: (key, vars) => translate(DEFAULT_LANG, key, vars),
  formatDate: (v) => (v ? new Date(v).toLocaleDateString("fr-FR") : "—"),
  formatNumber: (n) => String(n),
  formatCurrency: (n, c = "XAF") => `${n} ${c}`,
};

/** Hook de traduction. Hors provider, retombe proprement sur le français. */
export function useI18n(): Ctx {
  return useContext(I18nContext) ?? FALLBACK;
}
