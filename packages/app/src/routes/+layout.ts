// since there's no dynamic data here, we can prerender
// it so that it gets served as a static asset in production
export const prerender = true;

import { browser } from "$app/env";
import { loadLocale } from "wuchale/load-utils";
import { loadRegionNames } from "#lib/data/region-names.js";
import { preferredLocale, setLocale } from "#lib/i18n.svelte.js";
import "../locales/main.loader.svelte.js";

export const load = async () => {
  if (browser) return await setLocale(preferredLocale());
  await Promise.all([loadLocale("en"), loadRegionNames("en")]);
};
