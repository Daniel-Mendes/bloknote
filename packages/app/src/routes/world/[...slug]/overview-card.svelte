<script lang="ts">
  import CommonsTopo from "#lib/components/commons-topo.svelte";
  import EditableDescription from "#components/editable/editable-description.svelte";
  import WeatherWidget from "#lib/components/weather-widget.svelte";
  import MapLinks from "#lib/components/map-links.svelte";
  import type { OsmFeature } from "osm-api";
  import { featureToType } from "#lib/data/parse/data.js";
  import { Button } from "#components/ui/button/index.js";
  import ClimbingStyles from "#components/climbing-styles.svelte";
  import { resolve } from "$app/paths";
  import EditableTag from "#components/editable/editable-tag.svelte";
  import { classifyClimbStyle } from "@bloknote/osm-climbing";
  import { cn } from "#lib/utils.js";

  let {
    feature,
    featureSlug,
    coordinates,
    onshowmap,
  }: {
    feature: OsmFeature;
    featureSlug: string;
    coordinates?: { lat: number; lon: number };
    onshowmap?: () => void;
  } = $props();

  const route = $derived(featureToType(feature) === "route");
  const tags = $derived(feature.tags ?? {});
  // Boulders have no bolts: do not offer to set their number (issue #551)
  const boulder = $derived(classifyClimbStyle(tags) === "boulder");
  let weatherExpanded = $state(false);
  let previousSlug = $state<string>();

  $effect(() => {
    const slug = featureSlug;
    if (previousSlug === undefined) {
      previousSlug = slug;
      return;
    }
    if (slug === previousSlug) return;
    previousSlug = slug;
    weatherExpanded = false;
  });
</script>

<section class="overflow-hidden rounded-md border" aria-label="{route ? 'Route' : 'Area'} overview">
  <!-- Routes: compact image next to the description and bolts on mobile (issue #410), like the
       desktop layout. Areas keep the full-width image on top. -->
  <div class={cn("grid", route && "grid-cols-[7rem_minmax(0,1fr)]", "sm:grid-cols-[12rem_minmax(0,1fr)_auto]")}>
    <div class={cn(route ? "border-r" : "border-b sm:border-b-0 sm:border-r")}>
      <CommonsTopo {feature} {featureSlug} embedded />
    </div>

    <div class="flex min-w-0 flex-col gap-3 p-3.5">
      <EditableDescription {feature} {featureSlug} />
      {#if route}
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {#if !boulder}
            <span class="inline-flex items-center gap-1.5">
              <EditableTag
                {feature}
                {featureSlug}
                tagKey="climbing:bolts"
                singleLine
                class="w-8 text-right text-sm"
                placeholder="?"
                aria-label="Number of bolts"
              />
              <span>bolts</span>
            </span>
          {/if}
          <span class="inline-flex items-center gap-1.5">
            <EditableTag
              {feature}
              {featureSlug}
              tagKey="author"
              singleLine
              class="min-w-36 text-sm"
              placeholder="First ascensionist"
              aria-label="First ascensionist"
            />
          </span>
        </div>
        <!-- Without coordinates there is no "Open in..." button: keep the direct one (issue #410) -->
        {#if onshowmap && !coordinates}
          <Button class="self-start" size="sm" variant="outline" onclick={onshowmap}>
            <span class="icon-[lucide--map] size-4" aria-hidden="true"></span>
            Show on map
          </Button>
        {/if}
      {:else if coordinates && !weatherExpanded}
        <ClimbingStyles {feature} />
        <WeatherWidget {coordinates} compact bind:expanded={weatherExpanded} />
      {:else}
        <ClimbingStyles {feature} />
      {/if}
    </div>

    <div
      class={cn(
        "border-t p-3.5 sm:border-t-0 sm:border-l",
        route && "col-span-2 sm:col-span-1",
      )}
    >
      {#if coordinates}
        <MapLinks {coordinates} name={tags.name} {feature} {onshowmap} />
      {/if}
      {#if !route}
        <a
          href={resolve(`/print?slug=${encodeURIComponent(featureSlug)}`)}
          class="mt-2 inline-flex size-8 items-center justify-center rounded-md border text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Print this sector"
          title="Print"
        >
          <span class="icon-[lucide--printer] size-4" aria-hidden="true"></span>
        </a>
      {/if}
    </div>
  </div>

  {#if !route && coordinates && weatherExpanded}
    <div class="border-t p-3.5">
      <WeatherWidget {coordinates} compact bind:expanded={weatherExpanded} />
    </div>
  {/if}
</section>
