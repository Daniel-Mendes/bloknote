import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

/**
 * The Hüsler scale (K0-K6), the de-facto international via ferrata difficulty scale named
 * after Eugen Hüsler, author of the standard German-language via ferrata guidebooks.
 *
 * OSM's `via_ferrata_scale` tag encodes this scale numerically, so the canonical grades are
 * the bare numbers the wiki prescribes ("3", "3+", "3+/4", ...) — the K prefix is added for
 * display only (issue #397). Every grade spans three entries — "n-" (bottom), "n", "n+"
 * (top) — plus the "n+/(n+1)" transition, giving the full ladder
 * K0- < K0 < K0+ < K0+/K1 < K1- < K1 < K1+ < K1+/K2 < ... < K6.
 * Pure grade n sits at rank 10n and the variants fill the gaps around it.
 *
 * People write the grades in several ways ("K3", "2-3", "K3+/K4"): all are accepted and
 * normalized to the bare OSM form, with a diagnostic offering the rewrite (issue #397).
 *
 * Ranks are shared with the Schall (French) via ferrata scale and the French alpinism scale —
 * K1..K6 correspond to F..ED — so they interconvert exactly.
 */

const gradeMapping: Scale["gradeMapping"] = new Map();
const alternateNames = new Map<string, string>();

/** Registers a canonical grade at its rank, with every accepted alternate spelling */
function put(rank: number, canonical: string, ...alternates: string[]) {
  gradeMapping.set(canonical, rank);
  for (const alternate of alternates) alternateNames.set(alternate, canonical);
}

for (let n = 0; n <= 6; n++) {
  put(10 * n - 2, `${n}-`, `K${n}-`);
  put(10 * n, `${n}`, `K${n}`);
  // "n+" sits at the top of its grade, so it leans toward the transition, and "n-" at the
  // bottom — conversions then land on the same grades as the pre-#397 mapping did
  if (n < 6) put(10 * n + 4, `${n}+`, `K${n}+`);
  if (n < 6) {
    put(
      10 * n + 6,
      `${n}+/${n + 1}`,
      `K${n}+/${n + 1}`,
      `K${n}+/K${n + 1}`,
      `${n}/${n + 1}`,
      `K${n}/${n + 1}`,
      `K${n}/K${n + 1}`,
      `${n}-${n + 1}`,
      `K${n}-${n + 1}`,
    );
  }
}
// The scale tops out at K6: "6+"/"K6+" clamp to the pure grade (issue #395)
alternateNames.set("6+", "6");
alternateNames.set("K6+", "6");

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const husler: Scale<"Huesler"> = {
  id: "Huesler",
  name: "Hüsler",
  description:
    "The via ferrata difficulty scale by Eugen Hüsler (K0-K6), from K0 (easy, sportive walking) to K6 (very hard, requiring real climbing technique).",
  gradeType: "viaFerrata",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  flags: "🏔️",
  usageCount: 0,
};

