import type { DataJSON } from "@bloknote/climbing-data-gen";
import { getName } from "./data.js";
import { regionNames } from "../region-names.js";
import { i18n } from "#lib/i18n.svelte.js";
import { getRoutePartLabel } from "./route-parts.js";

/** Like {@link getName}, with the regions in the current language. Not for the db worker. */
export function getLocalizedName(element: DataJSON | undefined) {
  if (element?.type === "geographic" && element.nameId !== undefined) {
    return regionNames(i18n.locale)[element.nameId] ?? element.name;
  }
  return element && (getName(element) || getRoutePartLabel(element));
}
