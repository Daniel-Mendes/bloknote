import { describe, expect, it } from "vitest";
import {
  commonsImageKey,
  findMatchingImageTag,
  findNextImageTagKey,
  formatPath,
  getImagesFromTags,
  LABEL_HEIGHT,
  layoutLabelYs,
  normalizeCommonsTitle,
  parsePath,
  topoPathColor,
} from "./topo-helpers.js";

describe("topo-helpers", () => {
  it("normalizes commons titles and URLs", () => {
    expect(normalizeCommonsTitle("https://commons.wikimedia.org/wiki/File:My_Crag.jpg")).toBe("File:My Crag.jpg");
    expect(commonsImageKey("File:My_Crag.jpg")).toBe(commonsImageKey("file:My Crag.jpg"));
  });

  it("extracts, matches, and increments image keys", () => {
    const tags = {
      wikimedia_commons: "File:Crag_A.jpg",
      "wikimedia_commons:path": "0.100,0.900|0.200,0.500A",
      "wikimedia_commons:1": "File:Crag_B.jpg",
    };
    const images = getImagesFromTags(tags);
    expect(images).toHaveLength(2);
    expect(images[0]!.key).toBe("wikimedia_commons");
    expect(images[1]!.key).toBe("wikimedia_commons:1");
    expect(findMatchingImageTag(tags, "file:Crag B.jpg")?.key).toBe("wikimedia_commons:1");
    expect(findNextImageTagKey(tags)).toBe("wikimedia_commons:2");
    expect(findNextImageTagKey({})).toBe("wikimedia_commons");
    expect(getImagesFromTags({ image: "https://example.com/crag.jpg" })).toEqual([
      {
        key: "image",
        pathKey: "image:path",
        title: "https://example.com/crag.jpg",
        normalizedTitle: "https://example.com/crag.jpg",
        drawable: false,
      },
    ]);
  });

  it("assigns stable distinct route colors", () => {
    expect(topoPathColor("route-a")).toBe(topoPathColor("route-a"));
    expect(topoPathColor("route-a")).not.toBe(topoPathColor("route-b"));
  });

  it("parses and formats route paths", () => {
    const raw = "0.100,0.900|0.500,0.500B:|0.600,0.200A";
    const parsed = parsePath(raw);
    expect(parsed).toEqual([
      { x: 0.1, y: 0.9, marker: "", dottedAfter: false },
      { x: 0.5, y: 0.5, marker: "B", dottedAfter: true },
      { x: 0.6, y: 0.2, marker: "A", dottedAfter: false },
    ]);
    expect(formatPath(parsed)).toBe(raw);
    expect(parsePath("2.0,0.5")).toEqual([]);
  });

  it("lays out route labels without stacking them (issue #167)", () => {
    // Labels at different heights keep their anchor position
    const spread = layoutLabelYs(
      [
        { x: 0.5, y: 0.2 },
        { x: 0.5, y: 0.6 },
      ],
      1,
    );
    expect(spread[0]).toBeCloseTo(0.24);
    expect(spread[1]).toBeCloseTo(0.64);
    // Overlapping labels are pushed below each other
    const stacked = layoutLabelYs(
      [
        { x: 0.3, y: 0.3 },
        { x: 0.32, y: 0.31 },
      ],
      1,
    );
    expect(stacked[1]!).toBeGreaterThanOrEqual(stacked[0]! + LABEL_HEIGHT - 1e-9);
    // Labels far apart horizontally do not push each other down
    const sideBySide = layoutLabelYs(
      [
        { x: 0.1, y: 0.3 },
        { x: 0.9, y: 0.3 },
      ],
      1,
      [0.1, 0.1],
    );
    expect(sideBySide[0]).toBeCloseTo(sideBySide[1]!, 6);
    // Labels are clamped inside the image
    const clamped = layoutLabelYs([{ x: 0.5, y: 0.99 }], 1);
    expect(clamped[0]).toBeLessThanOrEqual(0.99);
  });
});
