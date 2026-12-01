// since there's no dynamic data here, we can prerender
// it so that it gets served as a static asset in production
export const prerender = true;

import { loadLocale } from "wuchale/load-utils";
import { loadRegionNames } from "#lib/data/region-names.js";
import "../locales/main.loader.svelte.js";

// The pages are prerendered in English, the language of the user is loaded once hydrated
export const load = async () => {
  await Promise.all([loadLocale("en"), loadRegionNames("en")]);
};
