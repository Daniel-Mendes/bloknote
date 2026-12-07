import { describe, expect, it } from "bun:test";

import { applyOsc, parseOsc } from "./osc.ts";

const OSC = `<osm version="0.6" generator="mock">
<create>
  <node id="10" lat="48.4" lon="2.6" version="1" timestamp="2026-12-06T10:00:00Z" uid="5" user="Alice" changeset="123">
    <tag k="natural" v="cliff"/>
    <tag k="name" v="A &amp; B"/>
  </node>
  <way id="20" version="3" timestamp="2026-12-06T10:00:01Z" changeset="124">
    <nd ref="1"/><nd ref="2"/>
    <tag k="natural" v="cliff"/>
  </way>
  <relation id="30" version="2" timestamp="2026-12-06T10:00:02Z"/>
</create>
<modify>
  <node id="11" lat="1" lon="2" version="2" timestamp="2026-12-06T10:00:03Z"/>
  <way id="40" version="5" timestamp="2026-12-06T10:00:04Z" changeset="125">
    <nd ref="3"/>
    <tag k="highway" v="path"/>
  </way>
</modify>
<delete>
  <node id="12" version="4" timestamp="2026-12-06T10:00:05Z"/>
  <way id="50" version="1" timestamp="2026-12-06T10:00:06Z"/>
</delete>
</osm>`;

const isCliff = (tags: Record<string, string>) => tags.natural === "cliff";

describe("osc", () => {
  it("parses create, modify and delete blocks", () => {
    const changes = parseOsc(OSC);
    expect(changes.create).toHaveLength(3);
    expect(changes.modify).toHaveLength(2);
    expect(changes.remove).toHaveLength(2);
    const [node, way, relation] = changes.create;
    expect(node).toMatchObject({
      type: "node",
      id: 10,
      version: 1,
      lat: 48.4,
      lon: 2.6,
      changeset: 123,
      user: "Alice",
      tags: { natural: "cliff", name: "A & B" },
    });
    expect(way).toMatchObject({ type: "way", id: 20, version: 3, nodes: [1, 2] });
    expect(relation).toMatchObject({ type: "relation", id: 30, version: 2 });
    expect(changes.modify[0]).toMatchObject({ type: "node", id: 11, version: 2 });
    expect(changes.modify[1]).toMatchObject({ type: "way", id: 40, version: 5, tags: { highway: "path" } });
    // Deletions only carry the identity and version of the element
    expect(changes.remove[0]).toMatchObject({ type: "node", id: 12, version: 4 });
    expect(changes.remove[1]).toMatchObject({ type: "way", id: 50, version: 1 });
  });

  it("plans coordinate re-fetches for matching elements and prunes the others", () => {
    const byId = new Map<string, any>([
      ["node/11", { type: "node", id: 11, version: 1, tags: { natural: "cliff" } }],
      ["node/12", { type: "node", id: 12, version: 3, tags: { natural: "cliff" } }],
      ["way/40", { type: "way", id: 40, version: 4, tags: { natural: "cliff" } }],
      ["way/60", { type: "way", id: 60, version: 9, tags: { natural: "cliff" } }],
    ]);
    const refetch = applyOsc(byId, parseOsc(OSC), isCliff);
    // Created and modified cliff elements wait for a coordinate re-fetch
    expect([...refetch.keys()].sort()).toEqual(["node/10", "way/20"]);
    // node 11 was modified without its cliff tag anymore: pruned
    expect(byId.has("node/11")).toBe(false);
    // node 12 deleted at version 4 while the cache holds version 3: pruned
    expect(byId.has("node/12")).toBe(false);
    // way 40 was modified to lose its cliff tag (cache at version 4, diff at version 5): pruned
    expect(byId.has("way/40")).toBe(false);
    // way 60 is not part of the diff: untouched
    expect(byId.has("way/60")).toBe(true);
  });

  it("ignores deletions of unknown or newer elements", () => {
    const byId = new Map<string, any>([
      ["node/12", { type: "node", id: 12, version: 5, tags: { natural: "cliff" } }],
    ]);
    const refetch = applyOsc(byId, parseOsc(OSC), isCliff);
    expect([...refetch.keys()].sort()).toEqual(["node/10", "way/20"]);
    // node 12 was deleted at version 4 but the cache holds version 5: kept
    expect(byId.has("node/12")).toBe(true);
  });
});
