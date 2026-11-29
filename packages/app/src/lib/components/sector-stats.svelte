<script lang="ts">
  import { building } from "$app/env";
  import type { DataJSON } from "@bloknote/climbing-data-gen";
  import type { OsmFeature } from "osm-api";
  import { getAppState } from "#lib/data/app-state.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { collectLoadedOsmNodes } from "#lib/data/parse/diagnostics.js";
  import {
    addRawSectorStats,
    cloneRawSectorStats,
    computeSectorStats,
    expandRawSectorStats,
    featureRawSectorStats,
    type StatStyleKey,
  } from "@bloknote/osm-climbing";
  import { gradingScales } from "#lib/data/grading-scales.svelte.js";
  import type { BoulderScaleId, RouteScaleId } from "@bloknote/holy-grade";
  import type { DataTree } from "#lib/types.js";
  import SectorGradeChart from "#lib/components/sector-grade-chart.svelte";

  let { item, slug }: { item: DataTree; slug: string } = $props();

  const appState = getAppState();

  let dbElements = $state.raw<Record<string, DataJSON>>({});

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
   * One stacked chart per style family: stacking only happens inside a single family, since
   * grades of different families are not comparable (issue #288). Mixed and dry tooling routes
   * plot with ice (issue #288), and the layout is always stacked (issue #299).
   */
  const STYLE_FAMILIES: { key: string; label: string; styles: StatStyleKey[] }[] = [
    { key: "rope", label: "Rope climbing", styles: ["sport", "viaferrata", "trad", "unknown", "toprope", "deepwater"] },
    { key: "ice", label: "Ice, Mixed & Dry-tooling", styles: ["ice", "mixed", "dry"] },
    { key: "boulder", label: "Boulder", styles: ["boulder"] },
    { key: "aid", label: "Aid", styles: ["aid"] },
  ];

  const typeGradeCharts = $derived(
    STYLE_FAMILIES.map((group) => ({
      ...group,
      count: group.styles.reduce(
        (sum, style) => sum + (stats.typeDistribution.find((t) => t.style === style)?.count ?? 0),
        0,
      ),
    })).filter((chart) => chart.count > 0),
  );
</script>

{#if stats.total > 0}
  <section class="flex flex-col gap-3 rounded-md border p-3.5" aria-label="Climbing statistics">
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
        <SectorGradeChart
          label={chart.label}
          count={chart.count}
          styles={chart.styles}
          distribution={stats.gradeDistribution}
        />
      {/each}
    </div>
  </section>
{/if}

