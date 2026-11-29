import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

const gradeMapping: Scale["gradeMapping"] = new Map();
for (let n = 1; n < 14; n++) {
  gradeMapping.set(`WI${n}`, 2 * n - 1);
  gradeMapping.set(`WI${n}/${n + 1}`, 2 * n);
}

const alternateNames = new Map<string, string>();
for (let n = 1; n < 13; n++) {
  alternateNames.set(`WI${n}/WI${n + 1}`, `WI${n}/${n + 1}`);
}

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

/** Common practice appends a +/- qualifier (WI5+, WI5-): normalize onto the base grade (issue #297) */
const stripSuffix = (grade: string) => grade.replace(/[+-]$/, "");

export const wi: Scale<"WI"> = {
  id: "WI",
  name: "World Ice",
  description: "Waterfall ice rating system as used in the Canadian Rockies.",
  gradeType: "ice",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(stripSuffix(grade.trim().toUpperCase())),
  flags: "🇨🇦",
  osmTagName: "wi",
  usageCount: 0,
};
