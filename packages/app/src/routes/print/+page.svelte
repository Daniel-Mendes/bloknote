<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { Button } from "#components/ui/button/index.js";
  import TopoOverlay from "#lib/components/topo/topo-overlay.svelte";
  import {
    directCommonsImage,
    findMatchingImageTag,
    getImagesFromTags,
    parsePath,
    type CommonsImage,
    type RouteOverlayPath,
  } from "#lib/components/topo/topo-helpers.js";
  import { extractRouteStyle, getGrade, ROUTE_STYLE_COLORS, ROUTE_STYLE_LABELS } from "@bloknote/osm-climbing";
  import { featureToType } from "#lib/data/parse/data.js";
  import { getAreaKindLabel } from "#lib/data/parse/diagnostics.js";
  import { getLocalizedName } from "#lib/data/parse/localized-name.js";
  import { dataClient } from "#lib/data/network/data-client.js";
  import type { DataJSON } from "@bloknote/climbing-data-gen";
  import type { OsmFeature } from "osm-api";

  /**
   * Printable guide of an area or sector (issue #198): title, description, metadata, a difficulty
   * distribution, the pictures with the routes numbered where they are drawn, and the numbered
   * route list. Replaces printing the whole app page: the browser print dialog produces the PDF.
   */

  const slug = $derived(page.url.searchParams.get("slug") ?? "");

  let feature = $state<OsmFeature>();
  let routes = $state<{ slug: string; feature: OsmFeature }[]>([]);
  let images = $state<CommonsImage[]>([]);
  let ratios = $state<Record<string, number | undefined>>({});
  let loading = $state(true);

  $effect(() => {
    const target = slug;
    let cancelled = false;
    loading = true;
    feature = undefined;
    routes = [];
    images = [];
    void (async () => {
      const node = await dataClient.getNode(target);
      if (cancelled) return;
      if (!node || node.type === "geographic") {
        loading = false;
        return;
      }
      const areaFeature = node as OsmFeature;
      feature = areaFeature;
      const found = await collectRoutes(target);
      if (cancelled) return;
      routes = found;
      // The pictures of the sector itself, completed with the ones referenced by its routes
      const seen = new Set<string>();
      const list: CommonsImage[] = [];
      for (const image of [
        ...getImagesFromTags(areaFeature.tags),
        ...found.flatMap((route) => getImagesFromTags(route.feature.tags)),
      ]) {
        if (seen.has(image.normalizedTitle)) continue;
        seen.add(image.normalizedTitle);
        list.push(image);
      }
      images = list;
      loading = false;
    })();
    return () => {
      cancelled = true;
    };
  });

  /** All the routes of the area, descending into sectors so the whole sector prints (issue #198) */
  async function collectRoutes(parentSlug: string): Promise<{ slug: string; feature: OsmFeature }[]> {
    const children = await dataClient.getChildren(parentSlug);
    if (!children) return [];
    const out: { slug: string; feature: OsmFeature }[] = [];
    for (const [childSlug, data] of Object.entries(children) as [string, DataJSON][]) {
      if (data.type === "geographic") continue;
      const type = featureToType(data);
      if (type === "route") out.push({ slug: childSlug, feature: data });
      else if (type === "area") out.push(...(await collectRoutes(childSlug)));
    }
    return out;
  }

  const numbering = $derived(new Map(routes.map((route, index) => [route.slug, index + 1])));

  function overlayPathsFor(image: CommonsImage): RouteOverlayPath[] {
    const paths: RouteOverlayPath[] = [];
    for (const route of routes) {
      const match = findMatchingImageTag(route.feature.tags, image.title);
      const points = parsePath(route.feature.tags?.[match?.pathKey ?? ""]);
      if (points.length === 0) continue;
      paths.push({
        slug: route.slug,
        // The routes are numbered on the pictures like in the list below (issue #198)
        label: String(numbering.get(route.slug) ?? ""),
        points,
        active: false,
      });
    }
    return paths;
  }

  const gradeCounts = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const route of routes) {
      const grade = getGrade(route.feature.tags ?? {})?.v.v;
      if (!grade) continue;
      counts.set(grade, (counts.get(grade) ?? 0) + 1);
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  });
  const maxGradeCount = $derived(Math.max(1, ...gradeCounts.map(([, count]) => count)));

  /**
   * Routes per style for each grade, rendered as stacked segments with the map color scheme
   * (issue #198): the type of route (sport, trad, …) is visible on the difficulty graph.
   */
  const gradeStyleCounts = $derived.by(() => {
    const counts = new Map<string, Map<string, number>>();
    for (const route of routes) {
      const grade = getGrade(route.feature.tags ?? {})?.v.v;
      if (!grade) continue;
      const style = extractRouteStyle(route.feature.tags ?? {}) ?? "other";
      let perStyle = counts.get(grade);
      if (!perStyle) counts.set(grade, (perStyle = new Map()));
      perStyle.set(style, (perStyle.get(style) ?? 0) + 1);
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  });

  /** The styles present in the sector, for the chart legend, in a stable order */
  const chartStyles = $derived([...new Set(gradeStyleCounts.flatMap(([, perStyle]) => [...perStyle.keys()]))]);

  const routeMeta = (routeFeature: OsmFeature): string[] => {
    const tags = routeFeature.tags ?? {};
    const meta: string[] = [];
    const grade = getGrade(tags)?.v.v;
    if (grade) meta.push(grade);
    const style = extractRouteStyle(tags);
    if (style) meta.push(ROUTE_STYLE_LABELS[style] ?? style);
    if (tags["climbing:length"]) meta.push(`${tags["climbing:length"]} m`);
    if (tags["climbing:bolts"]) meta.push(`${tags["climbing:bolts"]} bolts`);
    return meta;
  };
</script>

<svelte:head>
  <title>{getLocalizedName(feature) ?? "Print"}</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl bg-white p-6 text-black sm:p-10">
  <div class="no-print mb-6 flex items-center justify-between gap-2">
    <!-- resolve("/") keeps the link under the base path: a raw "/" breaks prerendering on
         GitHub Pages, where the site lives under /bloknote -->
    <a href={resolve("/")} class="text-sm text-neutral-500 underline underline-offset-2">← Back</a>
    <Button size="sm" onclick={() => window.print()}>
      <span class="icon-[lucide--printer] shrink-0 size-4"></span>
      Print / save as PDF
    </Button>
  </div>

  {#if loading}
    <p class="text-sm text-neutral-500">Loading…</p>
  {:else if !feature}
    <p class="text-sm text-neutral-500">Nothing to print. Open an area or a sector and click Print there.</p>
  {:else}
    <header class="mb-4">
      <h1 class="text-2xl font-semibold">{getLocalizedName(feature) ?? "Unnamed"}</h1>
      <p class="mt-1 text-xs text-neutral-500">
        {getAreaKindLabel(feature)}
        {#if routes.length > 0}
          · {routes.length} route{routes.length === 1 ? "" : "s"}
        {/if}
        · Printed from bloknote.org
      </p>
    </header>

    {#if feature.tags?.description}
      <p class="mb-6 whitespace-pre-line text-sm">{feature.tags.description}</p>
    {/if}

    {#if gradeCounts.length > 0}
      <section class="mb-6">
        <h2 class="mb-2 text-xs font-semibold uppercase text-neutral-500">Difficulties</h2>
        <div class="flex items-end gap-1">
          {#each gradeStyleCounts as [grade, perStyle] (grade)}
            <div class="flex flex-col items-center gap-0.5">
              <span class="text-[10px] text-neutral-600">{gradeCounts.find(([g]) => g === grade)?.[1]}</span>
              <!-- Stacked per route style, reusing the map colors (issue #198) -->
              <div class="flex w-6 flex-col-reverse">
                {#each chartStyles as style (style)}
                  {@const count = perStyle.get(style) ?? 0}
                  {#if count > 0}
                    <div
                      style:height={`${(count / maxGradeCount) * 60}px`}
                      style:background={ROUTE_STYLE_COLORS[style] ?? "#94a3b8"}
                    ></div>
                  {/if}
                {/each}
              </div>
              <span class="text-[10px]">{grade}</span>
            </div>
          {/each}
        </div>
        {#if chartStyles.length > 1}
          <div class="mt-2 flex flex-wrap gap-3 text-[10px] text-neutral-600">
            {#each chartStyles as style (style)}
              <span class="flex items-center gap-1">
                <span
                  class="inline-block size-2 rounded-sm"
                  style:background={ROUTE_STYLE_COLORS[style] ?? "#94a3b8"}
                ></span>
                {ROUTE_STYLE_LABELS[style] ?? style}
              </span>
            {/each}
          </div>
        {/if}
      </section>
    {/if}

    {#each images as image (image.normalizedTitle)}
      {@const imageData = directCommonsImage(image, {})}
      {@const paths = overlayPathsFor(image)}
      {#if imageData && paths.length > 0}
        <figure class="mb-6 break-inside-avoid">
          <div class="relative inline-block w-full">
            <img
              src={imageData.src}
              alt={image.normalizedTitle}
              class="block w-full"
              onload={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget as HTMLImageElement;
                if (naturalWidth && naturalHeight) ratios[image.normalizedTitle] = naturalWidth / naturalHeight;
              }}
            />
            {#if ratios[image.normalizedTitle]}
              <TopoOverlay ratio={ratios[image.normalizedTitle]!} {paths} pathOpacity={1} />
            {/if}
          </div>
        </figure>
      {/if}
    {/each}

    {#if routes.length > 0}
      <section>
        <h2 class="mb-2 text-xs font-semibold uppercase text-neutral-500">Routes</h2>
        <ol class="flex flex-col gap-3">
          {#each routes as route (route.slug)}
            {@const name = getLocalizedName(route.feature) ?? "Unnamed"}
            <li class="break-inside-avoid">
              <p class="text-sm">
                <span class="font-semibold">({numbering.get(route.slug)})</span>
                {name}
                {#each routeMeta(route.feature) as meta (meta)}
                  <span class="text-neutral-600">{meta}</span>
                {/each}
              </p>
              {#if route.feature.tags?.description}
                <p class="text-sm text-neutral-700">{route.feature.tags.description}</p>
              {/if}
            </li>
          {/each}
        </ol>
      </section>
    {/if}
  {/if}
</div>

<style>
  @media print {
    /* Only the document prints: the toolbar is hidden and the page margins are tightened */
    .no-print {
      display: none;
    }
    @page {
      margin: 12mm;
    }
  }
</style>