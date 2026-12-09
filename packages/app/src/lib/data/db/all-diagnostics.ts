import type { Database } from "@sqlite.org/sqlite-wasm";
import type { DataJSON } from "@bloknote/common";
import { getCoordinates } from "@bloknote/osm-climbing";
import type { OsmFeature } from "osm-api";
import {
  getFeatureDiagnostics,
  globalDiagnosticGroup,
  MULTIPLE_SECTORS_GROUP,
  type GlobalDiagnosticStat,
  type GlobalDiagnosticsResult,
  type TagDiagnostic,
} from "#lib/data/parse/diagnostics.js";

/** The world heatmap never needs every failing point: 0.5° cells shown as weights are enough */
const HEATMAP_CELLS_CAP = 4000;
/** Every N elements, the scan yields so the other messages of the worker can run */
const YIELD_EVERY = 5000;

/**
 * World scan of every tagging diagnostic (issue #468): streams every element like the subtree
 * stats do (issue #364: the whole world must never be materialized at once), and aggregates the
 * failures per diagnostic with 0.5° grid points for the heatmap. A cheap SQL pass over slug
 * strings (structure, route occurrences) avoids re-parsing features beyond the streamed one.
 *
 * `db` is only used for structure queries and on-demand parent/children fetches; `rows` streams
 * every element of the dataset (geographic ones included, they are skipped here).
 */
export async function scanAllDiagnostics(
  db: Database,
  rows: Iterable<{ slug: string; parentSlug: string; feature: DataJSON }>,
): Promise<GlobalDiagnosticsResult> {
  // Pass 1: structure and identifiers only, no feature parsing
  const parentTypes = new Map<string, string>();
  const childrenByParent = new Map<string, string[]>();
  const routeOccurrences = new Map<string, { slug: string; parentSlug: string }[]>();
  {
    const stmt = db.prepare("SELECT slug, parent_slug, type, osm_ref FROM elements WHERE type != 'geographic'");
    try {
      while (stmt.step()) {
        const slug = stmt.get(0) as string;
        const parentSlug = stmt.get(1) as string;
        const type = stmt.get(2) as string;
        parentTypes.set(slug, type);
        const siblings = childrenByParent.get(parentSlug);
        if (siblings) siblings.push(slug);
        else childrenByParent.set(parentSlug, [slug]);
        if (type === "route") {
          const ref = stmt.get(3) as string;
          const occurrences = routeOccurrences.get(ref) ?? [];
          occurrences.push({ slug, parentSlug });
          routeOccurrences.set(ref, occurrences);
        }
      }
    } finally {
      stmt.finalize();
    }
  }

  /** One aggregate per diagnostic id, with 0.5° grid cells for the heatmap */
  const stats = new Map<
    string,
    { severity: TagDiagnostic["severity"]; title: string; description: string; count: number; cells: Map<string, number> }
  >();

  function record(
    group: { id: string; title: string; description: string },
    severity: TagDiagnostic["severity"],
    feature: OsmFeature,
  ) {
    let stat = stats.get(group.id);
    if (!stat) {
      stat = { severity, title: group.title, description: group.description, count: 0, cells: new Map() };
      stats.set(group.id, stat);
    }
    stat.count++;
    const coordinates = getCoordinates(feature);
    if (coordinates && stat.cells.size < HEATMAP_CELLS_CAP) {
      const key = `${Math.round(coordinates.lat * 2) / 2},${Math.round(coordinates.lon * 2) / 2}`;
      stat.cells.set(key, (stat.cells.get(key) ?? 0) + 1);
    }
  }

  let scanned = 0;
  for (const { slug, parentSlug, feature } of rows) {
    if (feature.type === "geographic") continue;
    // Children of a route element are its parts: excluded like getDiagnosticsStatus does, they
    // would report the bottom/top points of a way route as duplicates of the route itself
    if (parentTypes.get(parentSlug) === "route") continue;
    scanned++;

    const osmFeature = feature as OsmFeature;
    // The parent feature only matters for the route bottom/top points (isRoutePartOf): loaded on
    // demand, they are few
    let parent: OsmFeature | undefined;
    if (/route_(bottom|top)/.test(osmFeature.tags?.climbing ?? "")) {
      const parentData = db.selectValue("SELECT data FROM elements WHERE slug = ?", [parentSlug]) as string | undefined;
      if (parentData) parent = JSON.parse(parentData) as OsmFeature;
    }
    // Children features feed the grade-range, crag-has-subareas and duplicate-route-parts checks
    const childSlugs = childrenByParent.get(slug);
    const children = childSlugs?.map((childSlug) => {
      const data = db.selectValue("SELECT data FROM elements WHERE slug = ?", [childSlug]) as string;
      return JSON.parse(data) as OsmFeature;
    });

    for (const diagnostic of getFeatureDiagnostics(osmFeature, children, parent)) {
      record(globalDiagnosticGroup(diagnostic), diagnostic.severity, osmFeature);
    }
    // Routes referenced by several sectors (issue #278): one failure per occurrence
    const occurrences = routeOccurrences.get(`${osmFeature.type}-${osmFeature.id}`);
    if (occurrences !== undefined && occurrences.length > 1) {
      record(MULTIPLE_SECTORS_GROUP, "warning", osmFeature);
    }

    if (scanned % YIELD_EVERY === 0) await new Promise((resolve) => setTimeout(resolve));
  }

  const diagnostics: GlobalDiagnosticStat[] = [...stats.entries()]
    .map(([id, stat]) => ({
      id,
      severity: stat.severity,
      title: stat.title,
      description: stat.description,
      count: stat.count,
      points: [...stat.cells.entries()].map(([key, count]) => {
        const [lat, lon] = key.split(",").map(Number);
        return { lat: lat!, lon: lon!, count };
      }),
    }))
    .sort((a, b) => b.count - a.count);

  return { diagnostics, scanned };
}