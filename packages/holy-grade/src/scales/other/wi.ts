import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

const gradeMapping: Scale["gradeMapping"] = new Map();
// Complete grade list: every number has -, base and + variants, numbered densely (issue #297)
for (let n = 0; n <= 13; n++) {
  gradeMapping.set(`WI${n}-`, 3 * n + 1);
  gradeMapping.set(`WI${n}`, 3 * n + 2);
  gradeMapping.set(`WI${n}+`, 3 * n + 3);
}

const alternateNames = new Map<string, string>();
for (let n = 0; n < 13; n++) {
  // Slash grades sit between n+ and (n+1)-: canonicalize onto n+ (issue #297)
  alternateNames.set(`WI${n}/${n + 1}`, `WI${n}+`);
  alternateNames.set(`WI${n}/WI${n + 1}`, `WI${n}+`);
}

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const wi: Scale<"WI"> = {
  id: "WI",
  name: "World Ice",
  description: "Waterfall ice rating system as used in the Canadian Rockies.",
  gradeType: "ice",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  flags: "🇨🇦",
  osmTagName: "wi",
  usageCount: 0,
};
