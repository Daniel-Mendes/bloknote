import { describe, expect, it } from "vitest";
import { searchState } from "./search-state.svelte.js";

/** Instantiates a fresh URL to serialize a query into, like the URL-sync effects do */
function queryUrl(search: string): URL {
  return new URL(`http://localhost/world/europe/france${search}`);
}

describe("searchState URL round-trip (issue #268, #391)", () => {
  it("writes the current query into the URL and restores it", () => {
    searchState.filters = {
      text: "grand crest",
      types: ["route"],
      styles: ["sport"],
      tags: [{ key: "wikimedia_commons", value: "" }],
      gradeMin: undefined,
      gradeMax: undefined,
      discipline: undefined,
      within: "europe/france",
      ungraded: undefined,
      gyms: undefined,
    };
    searchState.gradeText = { min: "6a", max: "7c" };
    searchState.premades = ["ticked"];
    searchState.minLengthText = "30";

    const url = queryUrl("");
    searchState.writeToUrl(url);
    expect(url.search).toBe(
      "?q=grand+crest&types=route&styles=sport&tags=wikimedia_commons&mine=ticked&gmin=6a&gmax=7c&minlen=30&within=europe%2Ffrance",
    );

    expect(searchState.restoreFromUrl(url.searchParams)).toBe(true);
    expect(searchState.filters.text).toBe("grand crest");
    expect(searchState.filters.types).toEqual(["route"]);
    expect(searchState.filters.tags).toEqual([{ key: "wikimedia_commons", value: "" }]);
    expect(searchState.filters.within).toBe("europe/france");
    expect(searchState.gradeText).toEqual({ min: "6a", max: "7c" });
    expect(searchState.premades).toEqual(["ticked"]);
    expect(searchState.minLengthText).toBe("30");
  });

  it("resets the query when the URL holds no search params (issue #391)", () => {
    // A query left over from a previous page must not survive a URL without params
    searchState.filters = {
      text: "old search",
      types: [],
      styles: ["boulder"],
      tags: [{ key: "wikimedia_commons", value: "" }],
      gradeMin: undefined,
      gradeMax: undefined,
      discipline: "route",
      within: "europe/spain",
      ungraded: undefined,
      gyms: undefined,
    };

    const url = queryUrl("");
    expect(searchState.restoreFromUrl(url.searchParams)).toBe(false);
    expect(searchState.filters.text).toBe("");
    expect(searchState.filters.tags).toEqual([]);
    expect(searchState.filters.styles).toEqual([]);
    expect(searchState.filters.discipline).toBeUndefined();
    expect(searchState.filters.within).toBeUndefined();
  });

  it("writes an explicit query snapshot without touching the current one (issue #391)", () => {
    searchState.filters = {
      text: "committed",
      types: [],
      styles: [],
      tags: [],
      gradeMin: undefined,
      gradeMax: undefined,
      discipline: "boulder",
    };
    searchState.premades = [];
    searchState.gradeText = { min: "", max: "" };
    searchState.minLengthText = "";

    const url = queryUrl("");
    searchState.writeToUrl(url, {
      filters: { ...searchState.filters, text: "draft", within: "europe/italy" },
      premades: ["rated"],
      gradeText: { min: "5a", max: "" },
      minLengthText: "12",
    });
    // The draft went to the URL (empty tags are dropped, seeded filters like the chart-set
    // discipline are carried over)...
    expect(url.search).toBe("?q=draft&mine=rated&gmin=5a&minlen=12&discipline=boulder&within=europe%2Fitaly");
    // ... while the committed search state is untouched
    expect(searchState.filters.text).toBe("committed");
    expect(searchState.filters.discipline).toBe("boulder");

    // The explore page then adopts the query from the URL on mount
    searchState.restoreFromUrl(url.searchParams);
    expect(searchState.filters.text).toBe("draft");
    expect(searchState.filters.within).toBe("europe/italy");
    expect(searchState.premades).toEqual(["rated"]);
  });
});