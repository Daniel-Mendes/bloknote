import { parseGrade, type ScaleId } from "@bloknote/holy-grade";
import { getGrade, scaleIdToTag } from "@bloknote/osm-climbing";
import type { Key, Tags } from "osm-api";

/**
 * org.bloknote.defs scale vocabulary -> holy-grade scale ids, used as the parse hint so a grade
 * recorded with a known scale resolves to its specific OSM grade tag (issue #542).
 */
const DEF_SCALE_IDS: Record<string, ScaleId> = {
  french: "French",
  yds_class: "YDS",
  uiaa: "UIAA",
  saxon: "Saxon",
  british_adjectival: "UKAdj",
  norwegian: "Scandinavian",
  ewbank: "Ewbank",
  polish: "Polish",
  font: "FB",
  hueco: "Hueco",
};

/**
 * Grade tag(s) for an OSM route from a logbook grade: the specific OSM grade tag(s) when the scale
 * is recognized (including danger ratings like "5.10a R" or "E1 5b"), the generic `climbing:grade`
 * tag with the raw value otherwise. `scale` is the org.bloknote.defs scale recorded on the tick,
 * when known: it disambiguates bare numeric grades like "7".
 */
export function tickGradeTags(grade: string | undefined, scale?: string): { key: Key; value: string }[] {
  const value = grade?.trim();
  if (!value) return [];
  const parsed = parseGrade(value, scale ? DEF_SCALE_IDS[scale] : undefined);
  const tags = [parsed?.primary, parsed?.danger].flatMap((part) =>
    part ? [{ key: scaleIdToTag(part.scale) ?? ("climbing:grade" as Key), value: part.grade }] : [],
  );
  return tags.length > 0 ? tags : [{ key: "climbing:grade" as Key, value }];
}

/**
 * Route info a merged tick could contribute to OSM: the grade tags, when the logbook states a grade
 * the route does not have yet. Ticks carry no other route info — the name and location already
 * matched, and ascent styles are personal, not route data.
 */
export function missingTickGradeTags(
  grade: string | undefined,
  routeTags: Tags,
  scale?: string,
): { key: Key; value: string }[] {
  if (!grade?.trim() || getGrade(routeTags)) return [];
  return tickGradeTags(grade, scale);
}
