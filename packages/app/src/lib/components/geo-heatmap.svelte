<script lang="ts">
  import "maplibre-gl/dist/maplibre-gl.css";
  import { onMount } from "svelte";
  import { Map, NavigationControl, type GeoJSONSource } from "#lib/maplibre.js";
  import { VECTOR_STYLE } from "./location-map-helper.js";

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
  }: {
    points: HeatmapPoint[];
    label?: string;
    /** Active selection as "minLon,minLat,maxLon,maxLat", drawn as an outline (issue #406) */
    area?: string;
    /** Called with the selected bbox after a shift+drag lasso, or undefined when cleared (issue #406) */
    onselect?: (bbox: HeatmapBbox | undefined) => void;
  } = $props();
  let host = $state<HTMLDivElement>();
  let map = $state.raw<Map>();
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

  // Shift+drag lasso (issue #406): maplibre's own shift+drag box zoom is replaced by a rubber
  // band that selects the logs inside the rectangle instead of zooming.
  let selecting = $state(false);
  let band = $state<{ left: number; top: number; width: number; height: number } | undefined>();
  let bandStart: { x: number; y: number } | undefined;

  function relativePosition(event: PointerEvent): { x: number; y: number } {
    const rect = host!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function pointerDown(event: PointerEvent) {
    if (!event.shiftKey || !map) return;
    event.preventDefault();
    // maplibre listens for mousedown, which fires after pointerdown: disabling drag pan here
    // still prevents it from engaging
    map.dragPan.disable();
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
    const mapInstance = map;
    const start = bandStart;
    bandStart = undefined;
    band = undefined;
    mapInstance?.dragPan.enable();
    if (!mapInstance || !start) return;
    const end = relativePosition(event);
    // A tiny drag is a plain shift+click: clear the selection instead of selecting a sliver
    if (Math.abs(end.x - start.x) < 4 || Math.abs(end.y - start.y) < 4) {
      onselect?.(undefined);
      return;
    }
    const a = mapInstance.unproject([start.x, start.y]);
    const b = mapInstance.unproject([end.x, end.y]);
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

  onMount(() => {
    if (!host) return;
    map = new Map({
      container: host,
      style: VECTOR_STYLE,
      center: [0, 30],
      zoom: 1.5,
      attributionControl: { compact: true },
    });
    map.addControl(new NavigationControl(), "top-right");
    // Shift+drag is repurposed for the selection lasso (issue #406)
    map.boxZoom.disable();
    map.on("load", () => {
      if (!map) return;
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
          "heatmap-opacity": 0.85,
        },
      });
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
      ready = true;
    });
    return () => map?.remove();
  });

  $effect(() => {
    const next = collection();
    if (!ready || !map) return;
    map.getSource<GeoJSONSource>("activity-heat")?.setData(next);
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
  });

  $effect(() => {
    const value = area;
    if (!ready || !map) return;
    map.getSource<GeoJSONSource>("activity-area")?.setData(areaCollection(value));
  });
</script>

<div
  bind:this={host}
  class="relative h-72 w-full overflow-hidden rounded-md {selecting ? 'cursor-crosshair' : ''}"
  role="img"
  aria-label={label}
  onpointerdown={pointerDown}
  onpointermove={pointerMove}
  onpointerup={pointerUp}
  onpointercancel={() => {
    selecting = false;
    band = undefined;
    bandStart = undefined;
    map?.dragPan.enable();
  }}
>
  {#if band}
    <div
      class="pointer-events-none absolute border border-primary bg-primary/10"
      style:left="{band.left}px"
      style:top="{band.top}px"
      style:width="{band.width}px"
      style:height="{band.height}px"
    ></div>
  {/if}
</div>
