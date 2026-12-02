import { describe, expect, it } from "vitest";
import type { SearchFilters } from "./types.js";
import { buildFilterQuery } from "./filter-query.js";

const filters: SearchFilters = {
  text: "",
  types: ["route"],
  styles: ["boulder"],
  tags: [],
  gradeMin: 8,
  discipline: "boulder",
};

describe("buildFilterQuery", () => {
  it("builds a single valid select for grade-filtered only-match lookups", () => {
    const query = buildFilterQuery(filters, "slug, data");

    expect(query?.sql.startsWith("SELECT slug, data FROM elements WHERE ")).toBe(true);
    expect(query?.sql).not.toContain("WHERE SELECT");
    expect(query?.sql).toContain("grade_ref >= ?");
    expect(query?.bind).toContain(8);
  });

  it("uses the slim slug projection for streaming searches", () => {
    expect(buildFilterQuery(filters)?.sql.startsWith("SELECT slug FROM elements WHERE ")).toBe(true);
  });
});
