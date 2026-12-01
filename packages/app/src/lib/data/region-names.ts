import type { Locale } from "#lib/i18n.svelte.js";
import en from "./region-names/en.js";

const names = new Map<Locale, string[]>([["en", en]]);
const loaders: Record<Locale, () => Promise<{ default: string[] }>> = {
  en: async () => ({ default: en }),
  de: () => import("./region-names/de.js"),
  fr: () => import("./region-names/fr.js"),
  es: () => import("./region-names/es.js"),
  it: () => import("./region-names/it.js"),
  pt: () => import("./region-names/pt.js"),
};

export async function loadRegionNames(locale: Locale) {
  if (names.has(locale)) return;
  names.set(locale, (await loaders[locale]()).default);
}

export function regionNames(locale: Locale) {
  return names.get(locale) ?? en;
}
