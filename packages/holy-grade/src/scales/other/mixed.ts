import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

const gradeMapping: Scale["gradeMapping"] = new Map();
// Complete grade list: every number has -, base and + variants, numbered densely (issue #297)
for (let n = 0; n <= 13; n++) {
  gradeMapping.set(`M${n}-`, 3 * n + 1);
  gradeMapping.set(`M${n}`, 3 * n + 2);
  gradeMapping.set(`M${n}+`, 3 * n + 3);
}

const alternateNames = new Map<string, string>();
for (let n = 0; n < 13; n++) {
  // Slash grades sit between n+ and (n+1)-: canonicalize onto n+ (issue #297)
  alternateNames.set(`M${n}/M${n + 1}`, `M${n}+`);
  alternateNames.set(`M${n}/${n + 1}`, `M${n}+`);
}

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const mixed: Scale<"Mixed"> = {
  id: "Mixed",
  name: "Mixed",
  description: "Mixed climbing has its own grading scale that roughly follows the WI rating system.",
  gradeType: "ice",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  flags: "🇨🇦",
  osmTagName: "mixed",
  usageCount: 0,
};
