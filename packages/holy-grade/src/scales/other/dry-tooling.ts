import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

const gradeMapping: Scale["gradeMapping"] = new Map();
// Complete grade list: every number has -, base and + variants, numbered densely (issue #297)
for (let n = 0; n <= 13; n++) {
  gradeMapping.set(`D${n}-`, 3 * n + 1);
  gradeMapping.set(`D${n}`, 3 * n + 2);
  gradeMapping.set(`D${n}+`, 3 * n + 3);
}

const alternateNames = new Map<string, string>();
for (let n = 0; n < 13; n++) {
  // Slash grades sit between n+ and (n+1)-: canonicalize onto n+ (issue #297)
  alternateNames.set(`D${n}/D${n + 1}`, `D${n}+`);
  alternateNames.set(`D${n}/${n + 1}`, `D${n}+`);
}

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const dryTooling: Scale<"DryTooling"> = {
  id: "DryTooling",
  name: "Dry Tooling",
  description:
    "The D-scale used for dry-tooling routes (ice tools on rock, no ice). Closely related to — but graded separately from — the Mixed (M) scale.",
  gradeType: "ice",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  usedIn: "Alpine ice/mixed climbing regions (Alps, Rockies, etc.)",
  flags: "🇨🇦🇫🇷",
  // Guessed OSM tag naming convention — no established climbing:grade:* key exists for this
  // scale yet, unlike the others (which were ported from real OSM usage).
  osmTagName: "dry_tooling",
  usageCount: 0,
};
