<script lang="ts">
  import { browser, building } from "$app/env";
  import { Chart, Layer, Axis, Rect, Text } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import type { DataJSON } from "@bloknote/climbing-data-gen";
  import type { OsmFeature } from "osm-api";
  import { Button } from "#components/ui/button/index.js";
  import { getAppState } from "#lib/data/app-state.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { collectLoadedOsmNodes } from "#lib/data/parse/diagnostics.js";
  import {
    addRawSectorStats,
    cloneRawSectorStats,
    computeSectorStats,
    expandRawSectorStats,
    featureRawSectorStats,
    STAT_STYLE_COLORS,
    STAT_STYLE_LABELS,
    type StatStyleKey,
  } from "@bloknote/osm-climbing";
  import { gradingScales } from "#lib/data/grading-scales.svelte.js";
  import type { BoulderScaleId, RouteScaleId } from "@bloknote/holy-grade";
  import type { DataTree } from "#lib/types.js";

  const LAYOUT_KEY = "bloknote:sector-stats-layout";

  let { item, slug }: { item: DataTree; slug: string } = $props();

  const appState = getAppState();

  let layout = $state<"stacked" | "double">("stacked");
  let dbElements = $state.raw<Record<string, DataJSON>>({});

  $effect(() => {
    if (!browser) return;
    const saved = localStorage.getItem(LAYOUT_KEY);
    if (saved === "stacked" || saved === "double") layout = saved;
  });

  function setLayout(next: "stacked" | "double") {
    layout = next;
    if (browser) localStorage.setItem(LAYOUT_KEY, next);
  }

  $effect(() => {
    const targetSlug = slug;
    // When the raw stats were precomputed by the data pipeline (issue #114), the subtree elements
    // are not needed: the few grade buckets are expanded instead of parsing every feature.
    if (item.stats?.raw) {
      dbElements = {};
      return;
    }
    if (building || !localDb.ready) {
      dbElements = {};
      return;
    }
    let cancelled = false;
    localDb.getSubtreeElements(targetSlug, 5000).then((res) => {
      if (!cancelled) dbElements = res.data;
    });
    return () => {
      cancelled = true;
    };
  });

  const features = $derived.by(() => {
    const merged = new Map<string, OsmFeature>();
    for (const [entrySlug, data] of Object.entries(dbElements)) {
      if (data.type !== "geographic") merged.set(entrySlug, data);
    }
    for (const [entrySlug, feature] of collectLoadedOsmNodes(item, slug)) merged.set(entrySlug, feature);
    return [...merged.entries()].map(([entrySlug, feature]) => {
      const reactive = appState.tree.getReactiveNode(entrySlug)?.feature;
      return reactive && reactive.type !== "geographic" ? reactive : feature;
    });
  });

  const scaleOptions = $derived({
    routeScale: gradingScales.effective("route") as RouteScaleId,
    boulderScale: gradingScales.effective("boulder") as BoulderScaleId,
  });

  const stats = $derived.by(() => {
    const precomputed = item.stats?.raw;
    if (!precomputed) return computeSectorStats(features, scaleOptions);

    // The precomputed stats only know the downloaded data: adjust them with the pending local
    // edits of this subtree (subtract the initial feature, add the final one)
    const raw = cloneRawSectorStats(precomputed);
    const subtreePrefix = `${slug}/`;
    for (const [changeSlug, change] of appState.osmUser.changes) {
      if (changeSlug !== slug && !changeSlug.startsWith(subtreePrefix)) continue;
      if (change.initial) addRawSectorStats(raw, featureRawSectorStats(change.initial as OsmFeature), -1);
      if (change.final) addRawSectorStats(raw, featureRawSectorStats(change.final as OsmFeature));
    }
    return expandRawSectorStats(raw, scaleOptions);
  });

  /**
   * Families used by the stacked layout: stacking only happens inside a single style family,
   * since grades of different families are not comparable (issue #288). Mixed and dry tooling
   * routes plot with ice.
   */
  const STYLE_FAMILIES: { key: string; label: string; styles: StatStyleKey[] }[] = [
    { key: "rope", label: "Rope climbing", styles: ["sport", "viaferrata", "trad", "unknown", "toprope", "deepwater"] },
    { key: "ice", label: "Ice & Mixed", styles: ["ice", "mixed", "dry"] },
    { key: "boulder", label: "Boulder", styles: ["boulder"] },
    { key: "aid", label: "Aid", styles: ["aid"] },
  ];

  /** Stacked layout: one plot per family. Double layout: one plot per style (issue #288). */
  const typeGradeCharts = $derived.by(() => {
    const groups =
      layout === "stacked"
        ? STYLE_FAMILIES
        : stats.typeDistribution.map((entry) => ({
            key: entry.style,
            label: STAT_STYLE_LABELS[entry.style],
            styles: [entry.style],
          }));
    return groups
      .map((group) => {
        const buckets = stats.gradeDistribution
          .map((bucket) => {
            let y0 = 0;
            const segments = group.styles.flatMap((style) => {
              const count = bucket.byStyle[style] ?? 0;
              if (count === 0) return [];
              const seg = { style, count, y0, y1: y0 + count, color: STAT_STYLE_COLORS[style] };
              y0 += count;
              return [seg];
            });
            return { grade: bucket.grade, total: y0, segments };
          })
          .filter((bucket) => bucket.total > 0);
        const count = group.styles.reduce(
          (sum, style) => sum + (stats.typeDistribution.find((t) => t.style === style)?.count ?? 0),
          0,
        );
        return { ...group, buckets, count };
      })
      .filter((chart) => chart.count > 0);
  });

  const padding = { top: 14, right: 10, bottom: 28, left: 30 };
</script>

{#if stats.total > 0}
  <section class="flex flex-col gap-3 rounded-md border p-3.5" aria-label="Climbing statistics">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span class="text-sm font-semibold text-foreground">{stats.total} climbs</span>
        {#if stats.categories.route > 0}
          <span>{stats.categories.route} routes</span>
        {/if}
        {#if stats.categories.boulder > 0}
          <span>{stats.categories.boulder} boulders</span>
        {/if}
        {#if stats.categories.ice > 0}
          <span>{stats.categories.ice} ice</span>
        {/if}
        {#if stats.ungraded > 0}
          <span>{stats.ungraded} ungraded</span>
        {/if}
      </div>

      <div class="inline-flex rounded-md border p-0.5">
        <Button
          size="xs"
          variant={layout === "stacked" ? "secondary" : "ghost"}
          onclick={() => setLayout("stacked")}
          title="One plot per family: rope climbing, ice and mixed, boulder, aid"
        >
          <span class="icon-[lucide--layers] shrink-0 size-4"></span>
          Stacked
        </Button>
        <Button
          size="xs"
          variant={layout === "double" ? "secondary" : "ghost"}
          onclick={() => setLayout("double")}
          title="One plot per style"
        >
          <span class="icon-[lucide--columns-2] shrink-0 size-4"></span>
          Double
        </Button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {#each stats.typeDistribution as entry (entry.style)}
        <span class="inline-flex items-center gap-1.5">
          <span class="size-2.5 rounded-xs" style:background-color={entry.color}></span>
          <span class="text-muted-foreground">{entry.label}:</span>
          <span class="font-medium">{entry.count}</span>
        </span>
      {/each}
    </div>

    <div class="grid gap-4 lg:grid-cols-2">
      {#each typeGradeCharts as chart (chart.key)}
        {@render typeGradeChart(chart)}
      {/each}
    </div>
  </section>
{/if}

{#snippet typeGradeChart(chart: (typeof typeGradeCharts)[number])}
  {@const maxCount = Math.max(1, ...chart.buckets.map((b) => b.total))}
  <div class="flex flex-col gap-1">
    <p class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      {#if chart.styles.length === 1}
        <span class="size-2.5 rounded-xs" style:background-color={STAT_STYLE_COLORS[chart.styles[0]!]}></span>
      {/if}
      {chart.label}
      <span class="font-normal">({chart.count})</span>
    </p>
    <div class="h-[170px] w-full overflow-x-auto">
      <div class="h-full" style:min-width="{Math.max(220, chart.buckets.length * 26)}px">
        <Chart
          data={chart.buckets}
          height={170}
          x="grade"
          y="total"
          xScale={scaleBand().padding(0.22)}
          yScale={scaleLinear()}
          yDomain={[0, maxCount]}
          {padding}
        >
          {#snippet children({ context })}
            <Layer>
              <Axis placement="left" ticks={Math.min(4, maxCount)} grid rule />
              <Axis placement="bottom" rule />
              {#each chart.buckets as bucket (bucket.grade)}
                {@const x = context.xScale(bucket.grade) ?? 0}
                {@const bw = context.xScale.bandwidth?.() ?? 16}
                {#each bucket.segments as seg (seg.style)}
                  {@const yTop = context.yScale(seg.y1)}
                  {@const yBot = context.yScale(seg.y0)}
                  <Rect {x} y={yTop} width={bw} height={Math.max(1, yBot - yTop)} fill={seg.color} rx={1} />
                {/each}
                <Text
                  x={x + bw / 2}
                  y={context.yScale(bucket.total) - 4}
                  textAnchor="middle"
                  fontSize={10}
                  value={String(bucket.total)}
                  class="fill-muted-foreground"
                />
              {/each}
            </Layer>
          {/snippet}
        </Chart>
      </div>
    </div>
  </div>
{/snippet}

