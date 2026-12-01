import type { Locale } from "#lib/i18n.svelte.js";

const names = new Map<Locale, string[]>();
const loaders: Record<Locale, () => Promise<{ default: string[] }>> = {
  en: () => import("./region-names/en.js"),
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
  return names.get(locale) ?? [];
}
