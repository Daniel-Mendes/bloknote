<script lang="ts">
  import {
    type SectorStats,
    type StatGradeType,
  } from "@bloknote/osm-climbing";
  import type { ScaleId } from "@bloknote/holy-grade";
  import GradeHistogram from "./charts/grade-histogram.svelte";
  import { CLUSTER_SEGMENTS } from "./location-map-helper.js";
  import { gradingScales } from "#lib/data/grading-scales.svelte.js";

  let {
    counts,
    stats,
    x,
    y,
  }: {
    /** Aggregated counts per pie segment key, shown as a legend (issue #396) */
    counts: Record<string, number>;
    /** Full stats of the clustered elements, once resolved from the local database */
    stats: SectorStats | undefined;
    x: number;
    y: number;
  } = $props();

  const visibleSegments = $derived(CLUSTER_SEGMENTS.filter((segment) => (counts[segment.key] ?? 0) > 0));
  const disciplines = $derived((stats?.disciplines ?? []).filter((d) => d.styles.some((s) => Object.keys(s.grades).length > 0)));

  const disciplineLabels: Record<StatGradeType, string> = {
    route: "Routes",
    boulder: "Boulders",
    ice: "Ice, mixed & dry tooling",
    aid: "Aid",
    viaFerrata: "Via ferrata",
    // No OSM grade tag maps to an alpinism scale, so no alpinism discipline is ever computed
    alpinism: "Alpinism",
  };

  function displayScale(type: StatGradeType): ScaleId {
    if (type === "ice") return "WI";
    if (type === "aid") return "Aid";
    return gradingScales.effective(type === "boulder" ? "boulder" : type === "viaFerrata" ? "viaFerrata" : "route") as ScaleId;
  }

  function noop() {}
</script>

<div
  class="pointer-events-none absolute z-10 flex max-h-[85%] w-72 flex-col gap-2 overflow-y-auto rounded-md border bg-popover p-3 text-popover-foreground shadow-md"
  style="left:{x}px; top:{y}px"
  aria-label="Cluster statistics"
>
  <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs">
    {#each visibleSegments as segment (segment.key)}
      <span class="flex items-center gap-1">
        <span class="size-2 shrink-0 rounded-full" style="background:{segment.color}"></span>
        {segment.label} · {counts[segment.key]}
      </span>
    {/each}
  </div>
  {#if stats}
    <p class="text-xs text-muted-foreground">
      {stats.total} climbs{#if stats.ungraded > 0} · {stats.ungraded} ungraded{/if}
    </p>
    {#each disciplines as discipline (discipline.type)}
      {@const label = disciplineLabels[discipline.type]}
      <GradeHistogram
        stats={discipline}
        compact
        scale={displayScale(discipline.type)}
        {label}
        onselect={noop}
        onempty={noop}
        onselectall={noop}
        onselectstyle={noop}
        onselectungraded={noop}
      />
    {/each}
  {/if}
</div>
