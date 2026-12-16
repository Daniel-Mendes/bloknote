import type { Key, Tags } from "osm-api";

/** Primary climbing styles that can be set on a feature, as OSM tags ("mixedrock" = sport + trad) */
export const STYLE_OPTIONS = [
  ["sport", "Sport"],
  ["trad", "Trad"],
  ["mixedrock", "Mixed rock"],
  ["boulder", "Boulder"],
  ["toprope", "Top rope"],
  ["aid", "Aid"],
  ["ice", "Ice"],
  ["mixed", "Mixed ice"],
  ["dry", "Dry tooling"],
  ["deepwater", "Deep-water solo"],
  ["viaferrata", "Via ferrata"],
] as const;

/** Every style tag that marks an explicit climbing style on a feature */
const STYLE_TAGS = STYLE_OPTIONS.filter(([key]) => key !== "mixedrock" && key !== "viaferrata").map(
  ([key]) => `climbing:${key}` as Key,
);

/** Whether the tags already carry an explicit climbing style (including style-implying grade tags) */
export function hasExplicitStyle(tags: Tags): boolean {
  if (tags.climbing === "via_ferrata" || tags.via_ferrata_scale !== undefined) return true;
  if (STYLE_TAGS.some((tag) => tags[tag] === "yes")) return true;
  // Grade tags imply their own style (boulder, aid, ice, mixed, dry tooling)
  const STYLE_GRADE_TAGS: Key[] = [
    "climbing:grade:fb",
    "climbing:grade:font",
    "climbing:grade:fontainebleau",
    "climbing:grade:hueco",
    "climbing:grade:vscale",
    "climbing:grade:aid",
    "climbing:grade:ice",
    "climbing:grade:mixed",
    "climbing:grade:dry",
  ];
  return STYLE_GRADE_TAGS.some((tag) => tags[tag] !== undefined);
}

/**
 * Tag patch replacing the primary climbing style of a feature in a single step (issue #571):
 * the selected style is set, the other style tags are dropped, and via ferrata moves to its
 * own tagging scheme.
 */
export function climbingStylePatch(tags: Tags, styleKey: string): {
  set?: Partial<Record<Key, string>>;
  remove?: Key[];
} {
  const patch: { set?: Partial<Record<Key, string>>; remove?: Key[] } = { set: {} };
  const keep =
    styleKey === "mixedrock"
      ? new Set<Key>(["climbing:sport", "climbing:trad"])
      : new Set<Key>([`climbing:${styleKey}` as Key]);
  const remove = STYLE_OPTIONS.flatMap(([key]) => {
    if (key === "mixedrock" || key === "viaferrata") return [];
    const tag = `climbing:${key}` as Key;
    return !keep.has(tag) && tags?.[tag] !== undefined ? [tag] : [];
  });
  if (styleKey === "viaferrata") {
    patch.set!.climbing = "via_ferrata";
  } else {
    for (const key of keep) patch.set![key] = "yes";
    if (tags?.climbing === "via_ferrata") patch.set!.climbing = "route";
    if (tags?.highway === "via_ferrata") remove.push("highway");
    if (tags?.sport === "via_ferrata") remove.push("sport");
    if (tags?.route === "via_ferrata") remove.push("route");
    if (tags?.via_ferrata_scale !== undefined) remove.push("via_ferrata_scale");
  }
  // Boulders are never multi-pitch: drop the flag and the pitch count when switching to boulder
  if (styleKey === "boulder") {
    if (tags?.["climbing:multipitch"] !== undefined) remove.push("climbing:multipitch");
    if (tags?.["climbing:pitches"] !== undefined) remove.push("climbing:pitches");
  }
  if (remove.length > 0) patch.remove = remove;
  return patch;
}