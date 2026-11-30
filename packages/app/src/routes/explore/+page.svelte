<script lang="ts">
  import { afterNavigate, goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import type { DataJSON } from "@bloknote/climbing-data-gen";
  import type { OsmFeature } from "osm-api";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { searchState } from "#lib/components/shell/sidebar/search-state.svelte.js";
  import { getItemUrl } from "#components/shell/sidebar/utils.js";
  import { computeSectorStats } from "@bloknote/osm-climbing";
  import { getLocalizedName } from "#lib/data/parse/localized-name.js";
  import { featureToType } from "#lib/data/parse/data.js";
  import { getGrade } from "@bloknote/osm-climbing";
  import { getParentSlug } from "#lib/helpers/slug.js";
  import { pageTitle } from "#lib/page-title.js";
  import { Button } from "#components/ui/button/index.js";

  const RETURN_STORAGE_KEY = "bloknote:explore-return";
  const ROW_HEIGHT = 34;
  const LIST_VIEWPORT = 323;

  /** All the matched elements (issue #237): the plots and the route list cover the whole query */
  let matches = $state.raw<Record<string, DataJSON>>({});
  $effect(() => {
    const slugs = searchState.result?.matches;
    if (!localDb.ready || !slugs || slugs.size === 0) {
      matches = {};
      return;
    }
    let cancelled = false;
    localDb
      .getElements([...slugs])
      .then((res) => {
        if (!cancelled) matches = res;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  });

  const entries = $derived(Object.entries(matches).filter(([, f]) => f.type !== "geographic"));
  const features = $derived(entries.map(([, f]) => f as OsmFeature));

  const stats = $derived(computeSectorStats(features));

  /** Every route (and graded boulder) matched by the query, in search order (issue #237) */
  const routeRows = $derived.by(() =>
    entries
      .map(([slug, data]) => {
        const feature = data as OsmFeature;
        const type = featureToType(feature);
        const isRoute = type === "route" || (type === "area" && feature.tags?.climbing === "boulder");
        if (!isRoute) return undefined;
        const parsed = getGrade(feature.tags ?? {});
        return {
          slug,
          name: getLocalizedName(feature) || "Unnamed",
          grade: parsed && parsed.v.scale !== "unknown" ? parsed.v.v : undefined,
          url: getItemUrl(getParentSlug(slug) ?? "", feature),
        };
      })
      .filter((row) => row !== undefined),
  );

  // Virtual list windowing: only the visible rows are rendered
  let scrollTop = $state(0);
  const visibleCount = $derived(Math.ceil(LIST_VIEWPORT / ROW_HEIGHT) + 2);
  const firstVisible = $derived(Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 1));

  // Back button, like the settings page: return to the page the user came from
  afterNavigate((navigation) => {
    const from = navigation.from?.url;
    if (from && !from.pathname.startsWith(resolve("/explore"))) {
      try {
        sessionStorage.setItem(RETURN_STORAGE_KEY, from.pathname + from.search);
      } catch {
        // Session storage unavailable: the back button falls back to the map
      }
    }
  });

  function goBack() {
    let target: string | null = null;
    try {
      target = sessionStorage.getItem(RETURN_STORAGE_KEY);
    } catch {
      // Session storage unavailable: fall back to the map
    }
    void goto(target ?? resolve("world"));
  }
</script>

<svelte:head>
  <title>{pageTitle("Explore search results")}</title>
  <meta name="description" content="Overview of the current search results." />
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 text-sm">
  <div class="flex items-center justify-between gap-2">
    <h1 class="text-lg font-medium">Explore search results</h1>
    <Button variant="ghost" onclick={goBack}>
      <span class="icon-[lucide--arrow-left] shrink-0 size-4"></span>
      Back
    </Button>
  </div>

  {#if !searchState.active}
    <p class="text-muted-foreground">No search is active. Set a search or filters from the sidebar first.</p>
  {:else if searchState.result === undefined}
    <p class="text-muted-foreground">
      {localDb.ready
        ? "No results"
        : "Searching everywhere needs all the data. Open an area first, or download everything in the sidebar."}
    </p>
  {:else}
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span class="font-semibold">{searchState.result.matches.size} matches</span>
      {#if searchState.result.status === "searching"}
        <span class="text-xs text-muted-foreground">Searching...</span>
      {:else if searchState.result.status === "paused"}
        <span class="text-xs text-muted-foreground">Paused — continue from the sidebar to load more.</span>
      {/if}
    </div>

    {#if stats.total > 0}
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {#each stats.typeDistribution as entry (entry.style)}
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2.5 rounded-xs" style:background-color={entry.color}></span>
            <span class="text-muted-foreground">{entry.label}:</span>
            <span class="font-medium">{entry.count}</span>
          </span>
        {/each}
        {#if stats.ungraded > 0}
          <span class="text-muted-foreground">{stats.ungraded} ungraded</span>
        {/if}
      </div>

      <!-- The charts were removed; they will be redone from scratch in a future release -->
      <div class="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
        <span class="icon-[lucide--chart-column] size-4 shrink-0" aria-hidden="true"></span>
        Charts are coming in a future release.
      </div>
    {:else}
      <p class="text-muted-foreground">No climbing elements among the matches.</p>
    {/if}

    {#if routeRows.length > 0}
      <div class="flex flex-col gap-1">
        <p class="text-xs font-medium text-muted-foreground">{routeRows.length} routes in the results</p>
        <div
          class="overflow-y-auto rounded-md border"
          style:height="{LIST_VIEWPORT}px"
          onscroll={(e) => (scrollTop = (e.currentTarget as HTMLElement).scrollTop)}
        >
          <div style:height="{routeRows.length * ROW_HEIGHT}px" style:position="relative">
            <div style:position="absolute" style:top="{firstVisible * ROW_HEIGHT}px" class="flex w-full flex-col">
              {#each routeRows.slice(firstVisible, firstVisible + visibleCount) as row (row.slug)}
                <a
                  href={row.url}
                  class="flex items-center justify-between gap-2 border-b px-3 text-sm hover:bg-muted"
                  style:height="{ROW_HEIGHT}px"
                >
                  <span class="truncate">{row.name}</span>
                  <span class="shrink-0 text-xs text-muted-foreground">{row.grade ?? ""}</span>
                </a>
              {/each}
            </div>
          </div>
        </div>
      </div>
    {/if}
  {/if}
</div>
