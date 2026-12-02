<script lang="ts">
  import { goto } from "$app/navigation";
  import { Button } from "#components/ui/button/index.js";
  import * as Dialog from "#components/ui/dialog/index.js";
  import { Input } from "#components/ui/input/index.js";
  import { Select } from "#components/ui/select/index.js";
  import { getItemUrl } from "#components/shell/sidebar/utils.js";
  import { getAppState } from "#lib/data/app-state.js";
  import {
    collectRegionParentOptions,
    ensureRegionLoaded,
    findCandidateRegionSlugs,
    loadHierarchyIndex,
    pickBestParentSlug,
    pickBestRegionSlug,
    type ParentOption,
  } from "#lib/data/region-locator.js";
  import { getParentSlug } from "#lib/helpers/slug.js";
  import { getLocalizedName } from "#lib/data/parse/localized-name.js";
  import { setFallbackCoordinates } from "#lib/data/route-location.js";
  import { untrack } from "svelte";
  import type { OsmFeature } from "osm-api";

  let {
    open = $bindable(false),
    kind,
    coordinates,
    currentSlug = "",
  }: {
    open?: boolean;
    kind: "route" | "sector";
    coordinates: { lat: number; lon: number } | undefined;
    currentSlug?: string;
  } = $props();

  const appState = getAppState();

  let loading = $state(false);
  let error = $state<string>();
  let regionSlug = $state<string>();
  let parentOptions = $state<ParentOption[]>([]);
  let selectedParentSlug = $state("");
  let name = $state("");
  let childSelection = $state("");
  let addingSector = $state(false);
  let sectorName = $state("");

  const childOptions = $derived(
    parentOptions.filter((option) => getParentSlug(option.slug) === selectedParentSlug),
  );
  const breadcrumbs = $derived.by(() => {
    if (!regionSlug || !selectedParentSlug) return [];
    const segments = selectedParentSlug.split("/");
    return segments.map((_, index) => {
      const slug = segments.slice(0, index + 1).join("/");
      const feature = appState.tree.getReactiveNode(slug)?.feature;
      return {
        slug,
        label: feature ? getLocalizedName(feature) || segments[index]! : segments[index]!,
        selectable: slug === regionSlug || slug.startsWith(`${regionSlug}/`),
      };
    });
  });

  $effect(() => {
    if (!open || !coordinates) return;
    const coords = coordinates;
    const preferred = untrack(() => currentSlug);

    loading = true;
    error = undefined;
    regionSlug = undefined;
    parentOptions = [];
    selectedParentSlug = "";
    childSelection = "";
    addingSector = false;
    sectorName = "";
    name = "";

    let cancelled = false;
    (async () => {
      const index = await loadHierarchyIndex();
      if (cancelled) return;
      if (!index) {
        error = "Could not load the region hierarchy index.";
        loading = false;
        return;
      }

      const candidates = findCandidateRegionSlugs(index, coords.lon, coords.lat);
      const bestRegion = pickBestRegionSlug(candidates, index, preferred);
      if (!bestRegion) {
        error = `No region covers (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}). Click inside a mapped region.`;
        loading = false;
        return;
      }

      const loaded = await ensureRegionLoaded(appState, bestRegion, index);
      if (cancelled) return;
      if (!loaded) {
        error = `Could not load region ${bestRegion}.`;
        loading = false;
        return;
      }

      const options = await collectRegionParentOptions(appState, bestRegion);
      if (cancelled) return;

      regionSlug = bestRegion;
      parentOptions = options;
      selectedParentSlug = pickBestParentSlug(options, bestRegion, coords);
      loading = false;
    })();

    return () => {
      cancelled = true;
    };
  });

  function selectParent(slug: string) {
    selectedParentSlug = slug;
    childSelection = "";
    addingSector = false;
  }

  function createSector() {
    if (!sectorName.trim() || !coordinates) return;
    const parent = appState.tree.getReactiveNode(selectedParentSlug);
    if (!parent) return;
    const slug = appState.createArea(parent, selectedParentSlug, sectorName.trim());
    setFallbackCoordinates(slug, coordinates);
    const depth = parentOptions.find((option) => option.slug === selectedParentSlug)?.depth ?? 0;
    parentOptions = [...parentOptions, { slug, label: sectorName.trim(), depth: depth + 1, coordinates }];
    selectParent(slug);
    sectorName = "";
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!coordinates || !selectedParentSlug) return;
    const parent = appState.tree.getReactiveNode(selectedParentSlug);
    if (!parent) return;

    const trimmedName = name.trim() || undefined;
    const newSlug =
      kind === "route"
        ? appState.createRoute(parent, selectedParentSlug, coordinates, trimmedName)
        : appState.createArea(parent, selectedParentSlug, trimmedName);

    if (kind === "sector") {
      setFallbackCoordinates(newSlug, coordinates);
    }

    const feature = parent.children?.[newSlug]?.feature;
    open = false;
    if (feature && feature.type !== "geographic") {
      void goto(getItemUrl(selectedParentSlug, feature as OsmFeature));
    }
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="max-w-md">
    <form onsubmit={submit} class="flex flex-col gap-4">
      <Dialog.Header>
        <Dialog.Title>{kind === "route" ? "Add route on map" : "Add sector on map"}</Dialog.Title>
        {#if coordinates}
          <Dialog.Description>
            Location: {coordinates.lat.toFixed(5)}, {coordinates.lon.toFixed(5)}
          </Dialog.Description>
        {/if}
      </Dialog.Header>

      {#if loading}
        <p class="text-sm text-muted-foreground">Detecting region and loading areas...</p>
      {:else if error}
        <p class="text-sm text-destructive">{error}</p>
      {:else if regionSlug}
        <div class="flex flex-col gap-3">
          <label class="flex flex-col gap-1 text-sm">
            <span class="font-medium">Name (optional)</span>
            <Input bind:value={name} placeholder={kind === "route" ? "Route name" : "Sector name"} autofocus />
          </label>

          <div class="flex flex-col gap-2 text-sm">
            <span class="font-medium">Parent</span>
            <nav aria-label="Parent hierarchy" class="flex flex-wrap items-center gap-1">
              {#each breadcrumbs as breadcrumb, index (breadcrumb.slug)}
                {#if index > 0}<span aria-hidden="true" class="text-muted-foreground">›</span>{/if}
                {#if breadcrumb.selectable}
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    class="h-auto px-1"
                    onclick={() => selectParent(breadcrumb.slug)}
                  >
                    {breadcrumb.label}
                  </Button>
                {:else}
                  <span>{breadcrumb.label}</span>
                {/if}
              {/each}
              {#if childOptions.length > 0}
                <span aria-hidden="true" class="text-muted-foreground">›</span>
                <Select
                  aria-label="Select child"
                  class="w-auto"
                  bind:value={childSelection}
                  onchange={(event) => event.currentTarget.value && selectParent(event.currentTarget.value)}
                >
                  <option value="">Select child</option>
                  {#each childOptions as option (option.slug)}
                    <option value={option.slug}>{option.label}</option>
                  {/each}
                </Select>
              {/if}
            </nav>
            {#if kind === "route"}
              {#if addingSector}
                <div class="flex items-center gap-2">
                  <Input bind:value={sectorName} placeholder="New sector name" autofocus />
                  <Button type="button" size="sm" disabled={!sectorName.trim()} onclick={createSector}>Add</Button>
                  <Button type="button" size="sm" variant="ghost" onclick={() => (addingSector = false)}>Cancel</Button>
                </div>
              {:else}
                <Button type="button" size="xs" variant="outline" class="self-start" onclick={() => (addingSector = true)}>
                  + Add sector
                </Button>
              {/if}
            {/if}
            <span class="text-xs text-muted-foreground">
              The closest crag or sector is selected automatically. Use the breadcrumbs or select a child to
              change it.
            </span>
          </div>
        </div>
      {/if}

      <Dialog.Footer>
        <Dialog.Close>
          {#snippet child({ props })}
            <Button {...props} type="button" variant="outline">Cancel</Button>
          {/snippet}
        </Dialog.Close>
        <Button type="submit" disabled={loading || !!error || !selectedParentSlug}>
          {kind === "route" ? "Create route" : "Create sector"}
        </Button>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>
