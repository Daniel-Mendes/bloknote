import { loadLocale } from "wuchale/load-utils";
import { locales } from "../locales/data.js";
import { loadRegionNames } from "./data/region-names.js";
import "../locales/main.loader.svelte.js";

export type Locale = (typeof locales)[number];
export { locales };

/** Names are not translated: each language is shown in itself */
export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
  pt: "Português",
};

const STORAGE_KEY = "bloknote:locale";
export const isLocale = (value: string | null | undefined): value is Locale => locales.includes(value as Locale);

export const i18n = $state<{ locale: Locale }>({ locale: "en" });

export async function setLocale(locale: Locale) {
  await Promise.all([loadLocale(locale), loadRegionNames(locale)]);
  i18n.locale = locale;
  document.documentElement.lang = locale;
  localStorage.setItem(STORAGE_KEY, locale);
}

/** The saved language, else the preferred browser language. */
export function preferredLocale(): Locale {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (isLocale(stored)) return stored;
  return navigator.languages.map((locale) => locale.split("-")[0]).find(isLocale) ?? "en";
}
