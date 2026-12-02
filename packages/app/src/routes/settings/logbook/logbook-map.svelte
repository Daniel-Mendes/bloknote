<script lang="ts">
  import "maplibre-gl/dist/maplibre-gl.css";
  import { onMount } from "svelte";
  import { Map, NavigationControl, type GeoJSONSource } from "#lib/maplibre.js";
  import { VECTOR_STYLE } from "#lib/components/location-map-helper.js";
  import type { LogbookTickDatum } from "./logbook-stats.js";
  import { heatPoints } from "./logbook-stats.js";

  let { data }: { data: LogbookTickDatum[] } = $props();
  let host = $state<HTMLDivElement>();
  let map = $state.raw<Map>();
  let ready = $state(false);
  const points = $derived(heatPoints(data));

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
    map.on("load", () => {
      if (!map) return;
      map.addSource("logbook-ticks", { type: "geojson", data: collection() });
      map.addLayer({
        id: "logbook-heat",
        type: "heatmap",
        source: "logbook-ticks",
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
      ready = true;
    });
    return () => map?.remove();
  });

  $effect(() => {
    const next = collection();
    if (!ready || !map) return;
    map.getSource<GeoJSONSource>("logbook-ticks")?.setData(next);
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
</script>

<div
  bind:this={host}
  class="h-72 w-full overflow-hidden rounded-md"
  role="img"
  aria-label="Map heatmap of climbing ticks"
></div>
