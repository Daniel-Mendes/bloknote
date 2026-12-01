<script lang="ts">
  import { building } from "$app/env";
  import type { ScaleId } from "@bloknote/holy-grade";
  import {
    STAT_STYLE_COLORS,
    STAT_STYLE_LABELS,
    type GradeBin,
    type SectorStats as Stats,
    type StatGradeType,
    type StatStyleKey,
  } from "@bloknote/osm-climbing";
  import GradeHistogram from "./charts/grade-histogram.svelte";
  import Loader from "./ui/loader.svelte";
  import { Button } from "./ui/button/index.js";
  import { getAppState } from "#lib/data/app-state.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { getDefaultGradingScales } from "#lib/data/parse/region-grading.js";
  import { sectorChartFilter } from "#lib/data/sector-chart-filter.svelte.js";
  import { gradingScales } from "#lib/data/grading-scales.svelte.js";
  import type { DataTree } from "#lib/types.js";

  let { item: _item, slug }: { item: DataTree; slug: string } = $props();

  const appState = getAppState();
  const defaults = $derived(getDefaultGradingScales(slug));
  let stats = $state.raw<Stats | undefined>();
  let error = $state<string | undefined>();
  let loading = $state(false);

  const disciplineLabels: Record<StatGradeType, string> = {
    route: "Routes",
    boulder: "Boulders",
    ice: "Ice, mixed & dry tooling",
    aid: "Aid",
    viaFerrata: "Via ferrata",
  };

  function displayScale(type: StatGradeType): ScaleId {
    if (type === "route") {
      return gradingScales.isKnown(defaults.route) ? defaults.route : (gradingScales.effective("route") as ScaleId);
    }
    if (type === "boulder") {
      return gradingScales.isKnown(defaults.boulder)
        ? defaults.boulder
        : (gradingScales.effective("boulder") as ScaleId);
    }
    if (type === "ice") return "WI";
    if (type === "aid") return "Aid";
    return gradingScales.effective("viaFerrata") as ScaleId;
  }

  function selection(type: StatGradeType, bin: GradeBin, style?: StatStyleKey, count?: number) {
    void sectorChartFilter.toggle({ slug, gradeType: type, scale: displayScale(type), bin, style }, count);
  }

  function selectStyle(type: StatGradeType, style: StatStyleKey) {
    const summary = stats?.disciplines
      .find((discipline) => discipline.type === type)
      ?.styles.find((entry) => entry.style === style);
    void sectorChartFilter.toggle({ slug, gradeType: type, scale: displayScale(type), style }, summary?.total);
  }

  $effect(() => {
    sectorChartFilter.setScope(slug);
    const revision = appState.osmUser.statsRevision;
    if (building || !localDb.ready) {
      stats = undefined;
      error = undefined;
      loading = false;
      return;
    }
    void revision;
    let cancelled = false;
    loading = true;
    error = undefined;
    localDb
      .getSubtreeStats(slug)
      .then((result) => {
        if (cancelled) return;
        stats = result.stats;
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        console.error("Failed to compute climbing statistics", cause);
        error = cause instanceof Error ? cause.message : "Failed to compute climbing statistics";
      })
      .finally(() => {
        if (!cancelled) loading = false;
      });
    return () => {
      cancelled = true;
    };
  });

  $effect(() => {
    const currentSlug = slug;
    return () => {
      if (sectorChartFilter.selection?.slug === currentSlug) sectorChartFilter.clear();
    };
  });
</script>

{#if error}
  <p class="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>
{:else if loading && !stats}
  <Loader class="h-24" />
{:else if !localDb.ready && !building}
  <div class="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
    <span class="icon-[lucide--database] size-4 shrink-0" aria-hidden="true"></span>
    Download the full database to compute charts for this place.
  </div>
{:else if stats?.total}
  <section class="flex flex-col gap-3 rounded-md border p-3.5" aria-label="Climbing statistics">
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span class="text-sm font-semibold text-foreground">{stats.total} climbs</span>
      {#each stats.disciplines as discipline (discipline.type)}
        <span>{discipline.total} {disciplineLabels[discipline.type].toLowerCase()}</span>
      {/each}
      {#if stats.ungraded > 0}
        <span>{stats.ungraded} ungraded</span>
      {/if}
    </div>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {#each stats.disciplines as discipline (discipline.type)}
        {#each discipline.styles as style (`${discipline.type}:${style.style}`)}
          <Button
            size="xs"
            variant={sectorChartFilter.selection?.gradeType === discipline.type &&
            sectorChartFilter.selection?.style === style.style &&
            sectorChartFilter.selection?.bin === undefined
              ? "default"
              : "outline"}
            aria-pressed={sectorChartFilter.selection?.gradeType === discipline.type &&
              sectorChartFilter.selection?.style === style.style &&
              sectorChartFilter.selection?.bin === undefined}
            onclick={() => selectStyle(discipline.type, style.style)}
            title="Filter by {STAT_STYLE_LABELS[style.style]}"
          >
            <span class="size-2.5 rounded-xs" style:background-color={STAT_STYLE_COLORS[style.style]}></span>
            <span class="text-muted-foreground">{STAT_STYLE_LABELS[style.style]}:</span>
            <span class="font-medium">{style.total}</span>
          </Button>
        {/each}
      {/each}
    </div>

    {#if sectorChartFilter.selection?.slug === slug}
      <div class="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2 text-xs">
        <span>
          Filtered by {sectorChartFilter.selection.bin?.label ?? "all grades"}
          {sectorChartFilter.selection.style
            ? `· ${STAT_STYLE_LABELS[sectorChartFilter.selection.style]}`
            : ""}
        </span>
        <button
          type="button"
          class="font-medium underline underline-offset-2"
          onclick={() => sectorChartFilter.clear()}
        >
          Clear
        </button>
      </div>
    {/if}
    <div class="grid gap-4 md:grid-cols-2">
      {#each stats.disciplines as discipline (discipline.type)}
        {#if discipline.styles.some((style) => Object.keys(style.grades).length > 0)}
          <GradeHistogram
            stats={discipline}
            scale={displayScale(discipline.type)}
            label={disciplineLabels[discipline.type]}
            selectedBin={sectorChartFilter.selection?.gradeType === discipline.type
              ? sectorChartFilter.selection.bin?.id
              : undefined}
            selectedStyle={sectorChartFilter.selection?.gradeType === discipline.type
              ? sectorChartFilter.selection.style
              : undefined}
            onselect={(bin, style, count) => selection(discipline.type, bin, style, count)}
          />
        {/if}
      {/each}
    </div>
  </section>
{/if}
