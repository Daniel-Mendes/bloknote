<script lang="ts">
  import { building } from "$app/env";
  import type { DataJSON } from "@bloknote/climbing-data-gen";
  import type { OsmFeature } from "osm-api";
  import { getAppState } from "#lib/data/app-state.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { collectLoadedOsmNodes } from "#lib/data/parse/diagnostics.js";
  import { computeSectorStats } from "@bloknote/osm-climbing";
  import type { DataTree } from "#lib/types.js";

  let { item, slug }: { item: DataTree; slug: string } = $props();

  const appState = getAppState();

  let dbElements = $state.raw<Record<string, DataJSON>>({});

  $effect(() => {
    const targetSlug = slug;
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

  const stats = $derived(computeSectorStats(features));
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

    <!-- The charts were removed; they will be redone from scratch in a future release -->
    <div class="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
      <span class="icon-[lucide--chart-column] size-4 shrink-0" aria-hidden="true"></span>
      Charts are coming in a future release.
    </div>
  </section>
{/if}
