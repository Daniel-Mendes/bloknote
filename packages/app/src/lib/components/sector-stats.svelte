<script lang="ts">
  import { building } from "$app/env";
  import type { ScaleId } from "@bloknote/holy-grade";
  import {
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
  import plural from "../../locales/plural.js";
  import { i18n } from "#lib/i18n.svelte.js";

  let {
    item: _item,
    slug,
    compact = false,
  }: {
    item: DataTree;
    slug: string;
    compact?: boolean;
  } = $props();

  const appState = getAppState();
  const defaults = $derived(getDefaultGradingScales(slug));
  let stats = $state.raw<Stats | undefined>();
  let error = $state<string | undefined>();
  let loading = $state(false);
  let notice = $state<string | undefined>();
  let noticeTimer: ReturnType<typeof setTimeout> | undefined;

  function showNotice(label: string) {
    notice = `No ${label} climbs in this place.`;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice = undefined), 2600);
  }

  function selectUngraded() {
    void sectorChartFilter.toggle(
      { slug, scale: displayScale("route"), ungraded: true },
      stats?.ungraded,
      compact,
    );
  }

  function selectGyms() {
    void sectorChartFilter.toggle({ slug, scale: displayScale("route"), gyms: true }, stats?.gyms, compact);
  }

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
    void sectorChartFilter.toggle({ slug, gradeType: type, scale: displayScale(type), bin, style }, count, compact);
  }

  $effect(() => {
    if (!compact) sectorChartFilter.setScope(slug);
    const revision = appState.osmUser.statsRevision;
    if (building || !localDb.ready) {
      stats = undefined;
      error = undefined;
      loading = false;
      return;
    }
    void revision;
    stats = localDb.cachedSubtreeStats(slug)?.stats;
    let cancelled = false;
    loading = !stats;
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
      if (!compact && sectorChartFilter.selection?.slug === currentSlug) sectorChartFilter.clear();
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
{:else if stats?.total || stats?.gyms}
  <section class={compact ? "flex flex-col gap-3" : "flex flex-col gap-4 rounded-md border p-3.5"} aria-label="Climbing statistics">
    <div class="flex items-center gap-2 text-xs text-muted-foreground">
      <span class="text-sm font-semibold text-foreground">
        {plural(stats.total, ["# climb", "# climbs"], i18n.locale)}
      </span>
      {#if stats.gyms > 0}
        <Button
          size="xs"
          variant="ghost"
          aria-pressed={sectorChartFilter.selection?.gyms === true}
          onclick={selectGyms}
          title="Filter for gyms"
        >
          {stats.gyms} gyms
        </Button>
      {/if}
      {#if stats.ungraded > 0}
        <Button
          size="xs"
          variant="ghost"
          aria-pressed={sectorChartFilter.selection?.ungraded === true}
          onclick={selectUngraded}
          title="Filter for ungraded climbs"
        >
          {stats.ungraded} ungraded
        </Button>
      {/if}
    </div>

    <div class={compact ? "grid gap-3" : "grid gap-4 md:grid-cols-2 xl:grid-cols-3"}>
      {#if stats.disciplines.some((discipline) => discipline.styles.some((style) => Object.keys(style.grades).length > 0))}
        {#each stats.disciplines as discipline (discipline.type)}
        {#if discipline.styles.some((style) => Object.keys(style.grades).length > 0)}
          <GradeHistogram
            stats={discipline}
            {compact}
            scale={displayScale(discipline.type)}
            label={disciplineLabels[discipline.type]}
            selectedBin={sectorChartFilter.selection?.gradeType === discipline.type
              ? sectorChartFilter.selection.bin?.id
              : undefined}
            selectedStyle={sectorChartFilter.selection?.gradeType === discipline.type
              ? sectorChartFilter.selection.style
              : undefined}
            onselectall={(count) =>
              sectorChartFilter.toggle(
                { slug, gradeType: discipline.type, scale: displayScale(discipline.type) },
                count,
                compact,
              )}
            onselectstyle={(style, count) =>
              sectorChartFilter.toggle(
                { slug, gradeType: discipline.type, scale: displayScale(discipline.type), style },
                count,
                compact,
              )}
            onselectungraded={(count) =>
              sectorChartFilter.toggle(
                { slug, gradeType: discipline.type, scale: displayScale(discipline.type), ungraded: true },
                count,
                compact,
              )}
            onselect={(bin, style, count) => selection(discipline.type, bin, style, count)}
            onempty={showNotice}
          />
        {/if}
        {/each}
      {:else if stats.gyms > 0}
        <div class="flex items-center gap-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground">
          <span class="icon-[lucide--building] size-4 shrink-0" aria-hidden="true"></span>
          Gyms here do not have outdoor route charts.
        </div>
      {/if}
    </div>
  </section>
  {#if notice}
    <div
      role="status"
      class="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg"
    >
      {notice}
    </div>
  {/if}
{:else if stats}
  <div class={compact ? "py-3 text-sm text-muted-foreground" : "rounded-md border border-dashed p-4 text-sm text-muted-foreground"}>
    Not much climbing data here yet. Charts will appear when routes or gyms are added.
  </div>
{/if}
