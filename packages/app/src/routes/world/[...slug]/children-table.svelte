<script lang="ts">
  import { resolve } from "$app/paths";
  import { featureToType } from "#lib/data/parse/data.js";
  import { getLocalizedName } from "#lib/data/parse/localized-name.js";
  import { extractRouteStyle, getGrade, isProjectRoute, ROUTE_STYLE_LABELS } from "@bloknote/osm-climbing";
  import { getAreaKindLabel } from "#lib/data/parse/diagnostics.js";
  import { isIceRoute, isTradRoute } from "@bloknote/osm-climbing";
  import TradCamIcon from "#components/trad-cam-icon.svelte";
  import type { DataTree } from "#lib/types.js";
  import HolyGrade from "#components/grade/holy-grade.svelte";
  import { sortChildren, type SortedChildren } from "#components/shell/sidebar/utils.ts";
  import * as Table from "#components/ui/table/index.js";
  import type { OsmFeature } from "osm-api";
  import { searchState } from "#lib/components/shell/sidebar/search-state.svelte.js";
  import MiniSectorStats from "./mini-sector-stats.svelte";
  import { atproto, sameElementRef } from "#lib/data/network/atproto.svelte.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";

  const {
    item = $bindable(),
  }: {
    item: DataTree;
  } = $props();

  // TODO: reuse sorting done in sidebar? How bad is it for perf to sort again, like this? Maybe we can just pass the sorted list down from the parent component, but that would require a lot of refactoring.
  const allChildren: SortedChildren | undefined = $derived.by(() => sortChildren(item));

  const itemChildren = $derived.by(() => item.children ?? {});
  const visible = (slug: string) =>
    !searchState.active || !searchState.result || searchState.result.visible.has(slug);
  let tickedSlugs = $state<string[]>([]);
  $effect(() => {
    const refs = [...new Set(atproto.ticks.flatMap((tick) => tick.subject ? [
      `${tick.subject.type}-${tick.subject.id}`,
    ] : []))];
    if (!localDb.ready || refs.length === 0) {
      tickedSlugs = [];
      return;
    }
    let cancelled = false;
    localDb
      .getByOsmRefs(refs)
      .then((entries) => {
        if (!cancelled) tickedSlugs = Object.values(entries).map((entry) => entry.slug);
      })
      .catch((error: unknown) => console.error("Failed to resolve ticked children:", error));
    return () => {
      cancelled = true;
    };
  });
  const ticked = (slug: string, feature: DataTree["feature"]) =>
    feature.type !== "geographic" &&
    (atproto.ticks.some((tick) => sameElementRef(tick.subject, { type: feature.type, id: feature.id })) ||
      tickedSlugs.some((tickedSlug) => tickedSlug.startsWith(`${slug}/`)));
</script>

<h2 class="text-lg font-semibold">Areas</h2>
<Table.Root>
  <Table.Body>
    {#if allChildren}
      {#each [...allChildren?.geographic, ...allChildren?.area] as slug (slug)}
        {#if visible(slug)}
        {const child = $derived(itemChildren[slug]!)}
        <Table.Row class="even:bg-muted/30">
          <Table.Cell class="font-medium">
            <a href={resolve("/world/[...slug]", { slug })}>
              {getLocalizedName(child.feature) || "No Name"}
            </a>
            {#if child.feature.type !== "geographic"}
              <span
                class="ml-1.5 inline-block rounded bg-muted px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground no-underline"
              >
                {getAreaKindLabel(child.feature)}
              </span>
            {/if}
          </Table.Cell>
          <Table.Cell class="w-24">
            {#if child.feature.type !== "geographic"}
              <MiniSectorStats {slug} />
            {:else}
              <span class="text-xs text-muted-foreground">Region</span>
            {/if}
          </Table.Cell>
          <Table.Cell class="w-8 text-center">
            {#if ticked(slug, child.feature)}
              <span class="icon-[lucide--check] size-4 text-emerald-600" aria-label="Ticked"></span>
            {/if}
          </Table.Cell>
        </Table.Row>
        {/if}
      {/each}
      {#each allChildren?.gym as slug (slug)}
        {#if visible(slug)}
        {const child = $derived(itemChildren[slug]!)}
        <Table.Row class="even:bg-muted/30">
          <Table.Cell class="font-medium">
            <a href={resolve("/world/[...slug]", { slug })} class="flex gap-1 items-center">
              <span class="icon-[lucide--building] shrink-0 size-5"></span>
              {getLocalizedName(child.feature) || "No Name"}
            </a>
          </Table.Cell>
          <Table.Cell class="text-xs text-muted-foreground">Gym</Table.Cell>
          <Table.Cell class="w-8"></Table.Cell>
        </Table.Row>
        {/if}
      {/each}
      {#each allChildren?.route as slug (slug)}
        {#if visible(slug)}
        {const child = $derived(itemChildren[slug]!)}
        {const routeTags = $derived((child.feature as OsmFeature).tags || {})}
        {const grade = $derived(getGrade(routeTags))}
        {const routeStyle = $derived(extractRouteStyle(routeTags))}
        <Table.Row class="even:bg-muted/30">
          <Table.Cell>
            <a href={resolve("/world/[...slug]", { slug })} class="font-medium underline underline-offset-2">
              {getLocalizedName(child.feature) || "No Name"}
            </a>
          </Table.Cell>
          <Table.Cell>
            <span class="inline-flex items-center gap-1">
              {#if grade}
                <HolyGrade class="text-xs font-semibold" grade={grade.v} />
              {:else if !isProjectRoute(routeTags)}
                <span class="icon-[lucide--circle-question-mark] shrink-0 size-5 text-destructive"></span>
              {/if}
              {#if isTradRoute(routeTags)}
                <TradCamIcon />
              {/if}
              {#if isIceRoute(routeTags)}
                <span
                  aria-label="Ice / dry-tooling route"
                  class="icon-[lucide--snowflake] shrink-0 size-3.5 shrink-0 text-cyan-500"
                ></span>
              {/if}
              {#if routeStyle}
                <span class="text-xs text-muted-foreground">
                  {ROUTE_STYLE_LABELS[routeStyle] ?? routeStyle}
                </span>
              {/if}
            </span>
          </Table.Cell>
          <Table.Cell class="w-8 text-center">
            {#if ticked(slug, child.feature)}
              <span class="icon-[lucide--check] size-4 text-emerald-600" aria-label="Ticked"></span>
            {/if}
          </Table.Cell>
        </Table.Row>
        {/if}
      {/each}
      {#each allChildren.other as slug (slug)}
        {#if visible(slug)}
        {const child = $derived(itemChildren[slug]!)}
        <Table.Row class="even:bg-muted/30">
          <Table.Cell class="font-medium">
            <a href={resolve("/world/[...slug]", { slug })}>
              {getLocalizedName(child.feature) || "No Name"}
            </a>
          </Table.Cell>
          <Table.Cell></Table.Cell>
          <Table.Cell class="w-8"></Table.Cell>
        </Table.Row>
        {/if}
      {/each}
    {:else}
      <Table.Row>
        <Table.Cell colspan={2}>No children</Table.Cell>
      </Table.Row>
    {/if}
  </Table.Body>
</Table.Root>
