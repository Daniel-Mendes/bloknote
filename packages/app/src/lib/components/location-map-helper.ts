import { resolve } from "$app/paths";
import type { OsmFeature } from "osm-api";
import type { MapElementFeature } from "#lib/data/db/types.js";
import { extractRouteStyle, FEATURE_COLORS, ROUTE_STYLE_COLORS, ROUTE_STYLE_LABELS } from "@bloknote/osm-climbing";
import { getCoordinates, getGrade } from "@bloknote/osm-climbing";
import { getColorFromGrade } from "#lib/data/network/grade.js";
import type { LayerSpecification } from "#lib/maplibre.js";
import type { Map as MapLibreMap } from "maplibre-gl";

import { getParentSlug } from "#lib/helpers/slug.js";

export const VECTOR_STYLE = "https://tiles.openfreemap.org/styles/liberty";

/**
 * Cliffs (issue #55) are only downloaded and drawn when the user zooms deep into the region of
 * the selected crag: there are too many of them to show worldwide.
 */
export const CLIFFS_MIN_ZOOM = 18;

export function partitionMapElements(features: MapElementFeature[]): {
  clustered: MapElementFeature[];
  other: MapElementFeature[];
} {
  const clustered: MapElementFeature[] = [];
  const other: MapElementFeature[] = [];
  for (const feature of features) {
    const type = feature.properties.elementType;
    const pointMarker = feature.geometry.type === "Point" && (type === "route" || type === "area" || type === "gym");
    (pointMarker ? clustered : other).push(feature);
  }
  return { clustered, other };
}

/** Resolves referenced node objects in the explicit order stored on an OSM way. */
export function orderedWayCoordinates(
  way: Extract<OsmFeature, { type: "way" }>,
  features: OsmFeature[],
): [number, number][] {
  const nodes = new Map(
    features
      .filter((feature) => feature.type === "node")
      .map((node) => [node.id, [node.lon, node.lat] as [number, number]]),
  );
  return (way.nodes ?? []).flatMap((id) => (nodes.has(id) ? [nodes.get(id)!] : []));
}

export function featureToMapElement(
  slug: string,
  feature: OsmFeature,
  fallbackCoords?: { lat: number; lon: number },
): MapElementFeature | undefined {
  const coords = getCoordinates(feature) ?? fallbackCoords;
  if (!coords) return undefined;
  const { lat, lon } = coords;

  const tags = feature.tags ?? {};
  const isCliff = tags.natural === "cliff";
  // Ways mapped as lines are routes too (issue #280): they cluster and fade like route points,
  // and their line geometry is drawn separately by the map (see the way-line layer)
  const isRoute =
    (feature.type === "node" || feature.type === "way") &&
    (tags.climbing === "route_bottom" ||
      tags.climbing === "route" ||
      tags.climbing === "route_top" ||
      tags.climbing === "route_start" ||
      tags.climbing === "abseil_route" ||
      tags.climbing === "toprope" ||
      tags.climbing === "drytooling" ||
      (tags.climbing !== "area" &&
        tags.climbing !== "crag" &&
        (tags["climbing:sport"] || tags["climbing:boulder"] || tags["climbing:trad"] || tags["climbing:grade"])));

  let elementType: MapElementFeature["properties"]["elementType"] = isCliff
    ? "cliff"
    : isRoute
      ? "route"
      : tags.sport === "climbing" && (tags.leisure === "sports_centre" || tags.leisure === "pitch")
        ? "gym"
        : "area";

  let fillColor = "#94a3b8";
  let strokeColor = "#ffffff";
  let routeStyle: string | undefined;
  let gradeStr: string | undefined;

  if (isCliff) {
    // Cliff ways carry their full path when the pipeline injected it (issue #441); without it a
    // short placeholder segment is drawn through the representative point
    const geometry = (feature as { geometry?: { lon: number; lat: number }[] }).geometry;
    const coordinates =
      feature.type === "way" && geometry && geometry.length > 1
        ? geometry.map((p) => [p.lon, p.lat] as [number, number])
        : [
            [lon - 0.00015, lat],
            [lon + 0.00015, lat],
          ];
    return {
      type: "Feature",
      geometry: { type: "LineString", coordinates },
      properties: {
        slug,
        name: tags.name ?? "Cliff",
        elementType: "cliff",
        fillColor: "transparent",
        strokeColor: FEATURE_COLORS.cliff.fill,
        href: resolve("/world/[...slug]", { slug }),
      },
    };
  }

  if (elementType === "route") {
    routeStyle = extractRouteStyle(tags);
    strokeColor = ROUTE_STYLE_COLORS[routeStyle] ?? "#64748b";
    const gradeObj = getGrade(tags)?.v;
    if (gradeObj) {
      gradeStr = gradeObj.v;
      if (gradeObj.scale !== "unknown") {
        fillColor = getColorFromGrade(gradeObj.v, gradeObj.scale);
      }
    }
  } else if (elementType === "area") {
    fillColor = FEATURE_COLORS.area.fill;
    strokeColor = FEATURE_COLORS.area.stroke;
  } else if (elementType === "gym") {
    fillColor = FEATURE_COLORS.gym.fill;
    strokeColor = FEATURE_COLORS.gym.stroke;
  }

  const parentSlug = getParentSlug(slug) ?? "";
  const href =
    feature.id < 0
      ? `${resolve("/world/[...slug]", { slug: parentSlug })}?id=${feature.type}-${feature.id}`
      : resolve("/world/[...slug]", { slug });

  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [lon, lat] },
    properties: {
      slug,
      name: tags.name ?? "Unnamed",
      elementType,
      routeStyle,
      grade: gradeStr,
      fillColor,
      strokeColor,
      href,
    },
  };
}

/**
 * Non-selection layers per elementType, used by the legend visibility toggles (issue #173).
 * Selection highlights stay visible regardless of the toggles.
 */
export const ELEMENT_TYPE_LAYERS: Record<string, string[]> = {
  route: ["routes", "route-labels", "clusters", "cluster-count"],
  area: ["areas"],
  gym: ["gyms"],
  cliff: ["cliffs", "cliff-points", "cliff-ways", "cliff-way-labels", "cliff-labels"],
  sector: ["sectors-fill", "sectors-label"],
};

/**
 * Shows or hides every non-selection layer of the given element types on the map.
 * Passing "all" (or an empty hidden set) restores the original filters.
 */
export function applyElementTypeVisibility(map: MapLibreMap, hiddenTypes: ReadonlySet<string>) {
  for (const [elementType, layerIds] of Object.entries(ELEMENT_TYPE_LAYERS)) {
    for (const layerId of layerIds) {
      if (!map.getLayer(layerId)) continue;
      const layer = CLIMBING_LAYERS.find((l) => l.id === layerId) as
        | (LayerSpecification & { filter?: unknown })
        | undefined;
      const base = layer?.filter;
      if (!base) continue;
      map.setFilter(
        layerId,
        hiddenTypes.has(elementType)
          ? ["all", base as any, ["!=", ["get", "elementType"], elementType]]
          : (base as any),
      );
    }
  }
}

export function formatPopupHtml(props: MapElementFeature["properties"]): string {
  const title = props.name || "Unnamed";
  let badge = "";
  if (props.elementType === "route") {
    const gradeText = props.grade ? ` · ${props.grade}` : "";
    const styleText = props.routeStyle ? `${ROUTE_STYLE_LABELS[props.routeStyle] ?? props.routeStyle} route` : "Route";
    badge = `${styleText}${gradeText}`;
  } else if (props.elementType === "cliff") {
    badge = "Cliff";
  } else if (props.elementType === "area") {
    badge = "Area / Crag";
  } else if (props.elementType === "sector") {
    badge = "Sector";
  } else if (props.elementType === "gym") {
    badge = "Gym";
  }

  return `<div class="font-semibold text-xs">${title}</div>${badge ? `<div class="text-[11px] opacity-80">${badge}</div>` : ""}`;
}

function escapeHtmlText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

/** Popup of a cliff point of the `cliff-points` layer (issue #55) */
export function cliffPopupHtml(props: { ref?: string; name?: string; pending?: boolean }): string {
  const ref = props.ref ?? "";
  const osmType = ref.startsWith("n") ? "node" : ref.startsWith("w") ? "way" : "relation";
  const name = props.name ? escapeHtmlText(props.name) : "Unnamed cliff";
  const link = `https://www.openstreetmap.org/${osmType}/${ref.slice(1)}`;
  const pending = props.pending ? ' · <span style="color:#d97706">pending edit</span>' : "";
  return (
    `<div class="font-semibold text-xs">${name}</div>` +
    `<div class="text-[11px] opacity-80">Cliff · <a href="${link}" target="_blank" rel="noopener noreferrer">${ref}</a>${pending}</div>`
  );
}

/**
 * Opacity expression fading features flagged `dimmed` by the active search filters (issue #215).
 * Features without the flag render at full opacity. The `boolean` coercion is required: MapLibre
 * v6 rejects a raw `get` as a `case` condition.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DIMMED_OPACITY = ["case", ["boolean", ["get", "dimmed"], false], 0.2, 1] as any;

export const CLIMBING_LAYERS: LayerSpecification[] = [
  {
    // Areas/crags with children (issue #444): a borderless, semi transparent fill enclosing all
    // the children, so nested areas stack while the map stays visible underneath. Selecting the
    // area happens through its name label or the selection outline (selected-sector).
    id: "sectors-fill",
    type: "fill",
    source: "climbing-elements",
    minzoom: 11,
    filter: ["all", ["==", ["get", "elementType"], "sector"], ["==", ["geometry-type"], "Polygon"]],
    paint: {
      "fill-color": ["get", "fillColor"],
      "fill-opacity": ["case", ["boolean", ["get", "dimmed"], false], 0.06, 0.3],
    },
  },
  {
    id: "sectors-label",
    type: "symbol",
    source: "climbing-elements",
    minzoom: 11,
    filter: ["==", ["get", "elementType"], "sector"],
    layout: {
      // No symbol-placement: point placement puts the name at the polygon centroid (issue #444)
      "text-field": ["get", "name"],
      "text-size": 11,
      "text-offset": [0, -0.6],
      "text-allow-overlap": false,
      "text-ignore-placement": false,
    },
    paint: {
      "text-color": "#475569",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.5,
      "text-opacity": DIMMED_OPACITY,
    },
  },
  {
    id: "selected-sector",
    type: "line",
    source: "climbing-elements",
    filter: ["all", ["==", ["get", "elementType"], "sector"], ["==", ["get", "slug"], ""]],
    paint: {
      "line-color": "#2563eb",
      "line-width": 3,
    },
  },
  {
    id: "selected-sector-label",
    type: "symbol",
    source: "climbing-elements",
    filter: ["all", ["==", ["get", "elementType"], "sector"], ["==", ["get", "slug"], ""]],
    layout: {
      "text-field": ["get", "name"],
      "text-size": 12,
      "text-offset": [0, -0.6],
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": "#1d4ed8",
      "text-halo-color": "#ffffff",
      "text-halo-width": 2,
    },
  },
  {
    id: "selected-cliff",
    type: "line",
    source: "climbing-elements",
    filter: ["all", ["==", ["get", "elementType"], "cliff"], ["==", ["get", "slug"], ""]],
    paint: {
      "line-color": "#2563eb",
      "line-width": 3.5,
    },
  },
  {
    id: "selected-cliff-label",
    type: "symbol",
    source: "climbing-elements",
    filter: ["all", ["==", ["get", "elementType"], "cliff"], ["==", ["get", "slug"], ""]],
    layout: {
      "symbol-placement": "line",
      "text-field": ["get", "name"],
      "text-size": 12,
      "text-offset": [0, -0.6],
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": "#1d4ed8",
      "text-halo-color": "#ffffff",
      "text-halo-width": 2,
    },
  },
  {
    id: "cliffs",
    type: "line",
    source: "climbing-elements",
    filter: ["==", ["get", "elementType"], "cliff"],
    paint: {
      "line-color": "#78350f",
      "line-width": 2.5,
      "line-opacity": DIMMED_OPACITY,
    },
  },
  {
    // Cliff points of the region of the selected crag, loaded on demand at high zoom (issue #55)
    id: "cliff-points",
    type: "circle",
    source: "cliff-points",
    minzoom: CLIFFS_MIN_ZOOM,
    filter: ["all", ["==", ["get", "elementType"], "cliff"], ["==", ["geometry-type"], "Point"]],
    paint: {
      "circle-radius": ["case", ["get", "created"], 6, 5],
      "circle-color": ["case", ["get", "created"], "#16a34a", "#78350f"],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5,
    },
  },
  {
    // Cliff ways of the region of the selected crag, drawn as lines with their real geometry
    // (issue #246). Shares the cliff-points source, whose features are Point or LineString.
    id: "cliff-ways",
    type: "line",
    source: "cliff-points",
    minzoom: CLIFFS_MIN_ZOOM,
    filter: ["all", ["==", ["get", "elementType"], "cliff"], ["==", ["geometry-type"], "LineString"]],
    paint: {
      "line-color": "#78350f",
      "line-width": 2.5,
      "line-opacity": DIMMED_OPACITY,
    },
  },
  {
    // Names of the cliff ways, placed along the line (issue #246)
    id: "cliff-way-labels",
    type: "symbol",
    source: "cliff-points",
    minzoom: 15,
    filter: ["all", ["==", ["get", "elementType"], "cliff"], ["==", ["geometry-type"], "LineString"]],
    layout: {
      "symbol-placement": "line",
      "text-field": ["get", "name"],
      "text-size": 10,
      "text-offset": [0, -0.6],
      "text-optional": true,
      "text-allow-overlap": false,
    },
    paint: {
      "text-color": "#78350f",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.5,
      "text-opacity": DIMMED_OPACITY,
    },
  },
  {
    id: "areas",
    type: "circle",
    source: "route-clusters",
    minzoom: 11,
    filter: ["==", ["get", "elementType"], "area"],
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 3, 9, 5, 14, 7],
      "circle-color": ["get", "fillColor"],
      "circle-stroke-color": ["get", "strokeColor"],
      "circle-stroke-width": 1.5,
      "circle-opacity": DIMMED_OPACITY,
      "circle-stroke-opacity": DIMMED_OPACITY,
    },
  },
  {
    id: "gyms",
    type: "circle",
    source: "route-clusters",
    minzoom: 11,
    filter: ["==", ["get", "elementType"], "gym"],
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 3, 9, 5, 14, 7],
      "circle-color": ["get", "fillColor"],
      "circle-stroke-color": ["get", "strokeColor"],
      "circle-stroke-width": 1.5,
      "circle-opacity": DIMMED_OPACITY,
      "circle-stroke-opacity": DIMMED_OPACITY,
    },
  },
  {
    // Marker clustering (issue #196): routes are clustered at low zoom instead of only being
    // added past a zoom threshold. Clicking a cluster expands it.
    id: "clusters",
    type: "circle",
    source: "route-clusters",
    filter: ["has", "point_count"],
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["get", "point_count"], 2, 10, 10, 14, 50, 18, 200, 22],
      "circle-color": "#2563eb",
      "circle-opacity": 0.8,
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5,
    },
  },
  {
    id: "cluster-count",
    type: "symbol",
    source: "route-clusters",
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-size": 11,
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": "#ffffff",
    },
  },
  {
    // Individual (unclustered) route points only render when zoomed in: at low zoom every route
    // far from its neighbours would show as a lone dot, flooding the dezoomed map (issue #272).
    // Clusters keep representing the dense areas, and the parent crags stay visible as areas.
    id: "routes",
    type: "circle",
    source: "route-clusters",
    minzoom: 11,
    filter: [
      "all",
      ["==", ["geometry-type"], "Point"],
      ["!", ["has", "point_count"]],
      ["==", ["get", "elementType"], "route"],
    ],
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 2.5, 12, 4, 15, 5.5, 18, 7.5],
      "circle-color": ["get", "fillColor"],
      "circle-stroke-color": ["get", "strokeColor"],
      "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 1, 14, 1.5, 17, 2],
      "circle-opacity": DIMMED_OPACITY,
      "circle-stroke-opacity": DIMMED_OPACITY,
    },
  },
  {
    // Selected route on the clustered route source (issue #196): routes no longer live in the
    // climbing-elements source, which is now reserved for areas, gyms, cliffs, and sectors
    id: "selected-ring-routes",
    type: "circle",
    source: "route-clusters",
    filter: [
      "all",
      ["==", ["geometry-type"], "Point"],
      ["!", ["has", "point_count"]],
      ["==", ["get", "elementType"], "route"],
      ["==", ["get", "slug"], ""],
    ],
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 6, 12, 9, 15, 12, 18, 15],
      "circle-color": "transparent",
      "circle-stroke-color": "#2563eb",
      "circle-stroke-width": 2.5,
    },
  },
  {
    id: "selected-ring",
    type: "circle",
    source: "route-clusters",
    filter: [
      "all",
      ["==", ["geometry-type"], "Point"],
      ["!=", ["get", "elementType"], "sector"],
      ["!=", ["get", "elementType"], "route"],
      ["==", ["get", "slug"], ""],
    ],
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 6, 12, 9, 15, 12, 18, 15],
      "circle-color": "transparent",
      "circle-stroke-color": "#2563eb",
      "circle-stroke-width": 2.5,
    },
  },
  {
    id: "route-labels",
    type: "symbol",
    source: "route-clusters",
    minzoom: 14,
    filter: [
      "all",
      ["==", ["geometry-type"], "Point"],
      ["!", ["has", "point_count"]],
      ["==", ["get", "elementType"], "route"],
    ],
    layout: {
      "text-field": ["get", "name"],
      "text-size": 11,
      "text-anchor": "bottom",
      "text-offset": [0, -0.7],
      "text-optional": true,
      "text-allow-overlap": false,
      "text-ignore-placement": false,
    },
    paint: {
      "text-color": "#1e293b",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.5,
      "text-opacity": DIMMED_OPACITY,
    },
  },
  {
    // Cliff names, shown when the cliffs are actually discernible (issue #196)
    id: "cliff-labels",
    type: "symbol",
    source: "climbing-elements",
    minzoom: 15,
    filter: ["==", ["get", "elementType"], "cliff"],
    layout: {
      "symbol-placement": "line",
      "text-field": ["get", "name"],
      "text-size": 10,
      "text-offset": [0, -0.6],
      "text-optional": true,
      "text-allow-overlap": false,
    },
    paint: {
      "text-color": "#78350f",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.5,
      "text-opacity": DIMMED_OPACITY,
    },
  },
  {
    // Line joining the bottom and top points of the currently open multipitch route (issue #135)
    id: "selected-route-line",
    type: "line",
    source: "route-line",
    filter: ["==", ["geometry-type"], "LineString"],
    paint: {
      "line-color": "#2563eb",
      "line-width": 2.5,
      "line-dasharray": [2, 2],
    },
  },
  {
    // Geometry of the way mapped as the currently open route (issue #280)
    id: "way-line",
    type: "line",
    source: "way-line",
    filter: ["==", ["geometry-type"], "LineString"],
    paint: {
      "line-color": "#2563eb",
      "line-width": 3,
      "line-opacity": 0.85,
    },
  },
  {
    // Lines of the route ways around the current view, fetched live from the OSM API: they show
    // without being selected, next to their clustered center points (issues #280, #375)
    id: "route-ways",
    type: "line",
    source: "route-ways",
    minzoom: 14,
    filter: ["==", ["geometry-type"], "LineString"],
    paint: {
      "line-color": "#64748b",
      "line-width": 2.5,
      "line-opacity": DIMMED_OPACITY,
    },
  },
  {
    // Nodes of the currently open route way: drag them to reshape the route (issue #375)
    id: "way-points",
    type: "circle",
    source: "way-points",
    minzoom: 14,
    filter: ["==", ["geometry-type"], "Point"],
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 14, 3.5, 18, 6],
      "circle-color": ["case", ["get", "pending"], "#d97706", "#2563eb"],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5,
    },
  },
];
