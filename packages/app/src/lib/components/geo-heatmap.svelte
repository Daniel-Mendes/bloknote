<script lang="ts">
  import { onMount } from "svelte";
  import type { GeoJSONSource, MapLayerMouseEvent } from "#lib/maplibre.js";
  import { attachSharedMap, getSharedMap, setHeatmapSelecting } from "./location-map.svelte";
  import type { MapElementFeature } from "#lib/data/db/types.js";

  export interface HeatmapPoint {
    lat: number;
    lon: number;
    count: number;
  }

  export interface HeatmapBbox {
    minLon: number;
    minLat: number;
    maxLon: number;
    maxLat: number;
  }

  let {
    points,
    label = "Climbing activity heatmap",
    area,
    onselect,
    /** All mapped routes of the local dataset: rendered as individual dots at high zoom instead
     * of the aggregated heatmap of climbed routes only (issue #407) */
    routes = [],
    /** Called with the feature's href when a route dot is clicked (issue #407) */
    onopen,
    height,
  }: {
    points: HeatmapPoint[];
    label?: string;
    /** Active selection as "minLon,minLat,maxLon,maxLat", drawn as an outline (issue #406) */
    area?: string;
    /** Called with the selected bbox after a shift+drag lasso, or undefined when cleared (issue #406) */
    onselect?: (bbox: HeatmapBbox | undefined) => void;
    routes?: MapElementFeature[];
    onopen?: (href: string) => void;
    /** Resizable height in px (issue #508); falls back to the natural size */
    height?: number;
  } = $props();
  let host = $state<HTMLDivElement>();
  let ready = $state(false);

  const EMPTY_COLLECTION = { type: "FeatureCollection" as const, features: [] };

  function areaCollection(value: string | undefined) {
    if (!value) return EMPTY_COLLECTION;
    const [minLon = 0, minLat = 0, maxLon = 0, maxLat = 0] = value.split(",").map(Number);
    return {
      type: "FeatureCollection" as const,
      features: [
        {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "Polygon" as const,
            coordinates: [
              [
                [minLon, minLat],
                [maxLon, minLat],
                [maxLon, maxLat],
                [minLon, maxLat],
                [minLon, minLat],
              ],
            ],
          },
        },
      ],
    };
  }

  // Shift+drag lasso (issue #406): the shared map's own shift+drag route lasso stands down
  // (setHeatmapSelecting), and the rubber band selects the logs inside the rectangle instead.
  let selecting = $state(false);
  let band = $state<{ left: number; top: number; width: number; height: number } | undefined>();
  let bandStart: { x: number; y: number } | undefined;

  function relativePosition(event: PointerEvent): { x: number; y: number } {
    const rect = host!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function pointerDown(event: PointerEvent) {
    const shared = getSharedMap();
    if (!event.shiftKey || !shared) return;
    event.preventDefault();
    // maplibre listens for mousedown, which fires after pointerdown: disabling drag pan here
    // still prevents it from engaging
    setHeatmapSelecting(true);
    shared.map.dragPan.disable();
    selecting = true;
    bandStart = relativePosition(event);
    band = { left: bandStart.x, top: bandStart.y, width: 0, height: 0 };
    host?.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent) {
    if (!selecting || !bandStart) return;
    const position = relativePosition(event);
    band = {
      left: Math.min(bandStart.x, position.x),
      top: Math.min(bandStart.y, position.y),
      width: Math.abs(position.x - bandStart.x),
      height: Math.abs(position.y - bandStart.y),
    };
  }

  function pointerUp(event: PointerEvent) {
    if (!selecting) return;
    selecting = false;
    setHeatmapSelecting(false);
    const shared = getSharedMap();
    const start = bandStart;
    bandStart = undefined;
    band = undefined;
    shared?.map.dragPan.enable();
    if (!shared || !start) return;
    const end = relativePosition(event);
    // A tiny drag is a plain shift+click: clear the selection instead of selecting a sliver
    if (Math.abs(end.x - start.x) < 4 || Math.abs(end.y - start.y) < 4) {
      onselect?.(undefined);
      return;
    }
    const a = shared.map.unproject([start.x, start.y]);
    const b = shared.map.unproject([end.x, end.y]);
    onselect?.({
      minLon: Math.min(a.lng, b.lng),
      maxLon: Math.max(a.lng, b.lng),
      minLat: Math.min(a.lat, b.lat),
      maxLat: Math.max(a.lat, b.lat),
    });
  }

  function collection() {
    return {
      type: "FeatureCollection" as const,
      features: points.map((point) => ({
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [point.lon, point.lat] },
        properties: { count: point.count },
      })),
    };
  }

  /** The mapped routes of the local dataset, as plain points (issue #407) */
  function routeCollection() {
    return {
      type: "FeatureCollection" as const,
      features: routes.filter((feature) => feature.geometry.type === "Point"),
    };
  }

  /** Fits the camera to the logs; also run when the shared map comes back from another consumer */
  function fitToPoints() {
    const map = getSharedMap()?.map;
    if (!map) return;
    if (points.length === 1) {
      const point = points[0]!;
      map.easeTo({ center: [point.lon, point.lat], zoom: 9 });
    } else if (points.length > 1) {
      const longs = points.map((point) => point.lon);
      const lats = points.map((point) => point.lat);
      map.fitBounds(
        [
          [Math.min(...longs), Math.min(...lats)],
          [Math.max(...longs), Math.max(...lats)],
        ],
        { padding: 40, maxZoom: 10 },
      );
    }
  }

  onMount(() => {
    if (!host) return;
    // Single map for the whole app (issue #455): the shared location map is mounted here, and the
    // heatmap layers are added on top of the full map context (OSM data, selection outlines)
    const detach = attachSharedMap(host, fitToPoints);
    const map = getSharedMap()!.map;
    // The heatmap is a world overview: reset the camera kept from the previous page, then fit
    map.jumpTo({ center: [0, 30], zoom: 1.5 });

    const enterRoutes = () => (map.getCanvas().style.cursor = "pointer");
    const leaveRoutes = () => (map.getCanvas().style.cursor = "");
    const clickRoute = (event: MapLayerMouseEvent) => {
      const href = event.features?.[0]?.properties?.href;
      if (typeof href === "string") onopen?.(href);
    };

    let disposed = false;
    const addLayers = () => {
      if (disposed) return;
      map.addSource("activity-heat", { type: "geojson", data: collection() });
      map.addLayer({
        id: "activity-heat",
        type: "heatmap",
        source: "activity-heat",
        paint: {
          "heatmap-weight": ["interpolate", ["linear"], ["get", "count"], 1, 0.35, 10, 1],
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 0.8, 9, 1.8],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 0, 12, 9, 28],
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            "rgba(0,0,0,0)",
            0.2,
            "#3b82f6",
            0.5,
            "#22c55e",
            0.7,
            "#facc15",
            1,
            "#ef4444",
          ],
          // The aggregated heatmap fades out at high zoom, where the individual route dots of the
          // local dataset take over (issue #407)
          "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], 10, 0.85, 13, 0.3],
        },
      });
      // Route-level dots (issue #407): the same point rendering as the main map's route layer,
      // shown from the zoom where the heatmap stops being readable
      map.addSource("activity-routes", { type: "geojson", data: routeCollection() });
      map.addLayer({
        id: "activity-routes",
        type: "circle",
        source: "activity-routes",
        minzoom: 11,
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 2.5, 12, 4, 15, 5.5, 18, 7.5],
          "circle-color": ["get", "fillColor"],
          "circle-stroke-color": ["get", "strokeColor"],
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 1, 14, 1.5, 17, 2],
          "circle-opacity": 0.9,
          "circle-stroke-opacity": 0.9,
        },
      });
      map.on("mouseenter", "activity-routes", enterRoutes);
      map.on("mouseleave", "activity-routes", leaveRoutes);
      map.on("click", "activity-routes", clickRoute);
      map.addSource("activity-area", { type: "geojson", data: areaCollection(undefined) });
      map.addLayer({
        id: "activity-area-fill",
        type: "fill",
        source: "activity-area",
        paint: { "fill-color": "#3b82f6", "fill-opacity": 0.08 },
      });
      map.addLayer({
        id: "activity-area-line",
        type: "line",
        source: "activity-area",
        paint: { "line-color": "#3b82f6", "line-width": 1.5 },
      });
      // No cluster pies in the heatmap (issue #509): only the heatmap itself, and the routes and
      // crags once zoomed in enough. The base map's cluster layers come back on detach.
      for (const id of ["clusters", "cluster-count"]) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
      }
      ready = true;
    };

    // The load event only fires once in the shared map's life: when the style is already loaded
    // (e.g. navigated from a world page) the layers are added right away
    if (map.getLayer("routes")) addLayers();
    else map.once("load", addLayers);

    const ro = new ResizeObserver(() => {
      if (host?.clientWidth) map.resize();
    });
    ro.observe(host);

    return () => {
      disposed = true;
      ready = false;
      setHeatmapSelecting(false);
      // Restore the base map's cluster layers for the next consumer (issue #509)
      for (const id of ["clusters", "cluster-count"]) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
      }
      ro.disconnect();
      map.off("mouseenter", "activity-routes", enterRoutes);
      map.off("mouseleave", "activity-routes", leaveRoutes);
      map.off("click", "activity-routes", clickRoute);
      for (const id of ["activity-heat", "activity-routes", "activity-area-fill", "activity-area-line"]) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      for (const id of ["activity-heat", "activity-routes", "activity-area"]) {
        if (map.getSource(id)) map.removeSource(id);
      }
      detach();
    };
  });

  $effect(() => {
    const next = collection();
    if (!ready) return;
    getSharedMap()?.map.getSource<GeoJSONSource>("activity-heat")?.setData(next);
    fitToPoints();
  });

  $effect(() => {
    const value = area;
    if (!ready) return;
    getSharedMap()?.map.getSource<GeoJSONSource>("activity-area")?.setData(areaCollection(value));
  });

  $effect(() => {
    const features = routeCollection();
    if (!ready) return;
    getSharedMap()?.map.getSource<GeoJSONSource>("activity-routes")?.setData(features);
  });
</script>

<div
  bind:this={host}
  class="relative h-72 w-full overflow-hidden rounded-md {selecting ? 'cursor-crosshair' : ''}"
  style:height={height ? `${height}px` : undefined}
  role="img"
  aria-label={label}
  onpointerdown={pointerDown}
  onpointermove={pointerMove}
  onpointerup={pointerUp}
  onpointercancel={() => {
    selecting = false;
    setHeatmapSelecting(false);
    band = undefined;
    bandStart = undefined;
    getSharedMap()?.map.dragPan.enable();
  }}
>
  {#if band}
    <div
      class="pointer-events-none absolute z-10 border border-primary bg-primary/10"
      style:left="{band.left}px"
      style:top="{band.top}px"
      style:width="{band.width}px"
      style:height="{band.height}px"
    ></div>
  {/if}
</div>
