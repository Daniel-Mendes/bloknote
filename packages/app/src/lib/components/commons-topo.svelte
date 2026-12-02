<script lang="ts">
  import { getAppState } from "#lib/data/app-state.js";
  import { extractRouteStyle, getGrade, ROUTE_STYLE_COLORS } from "@bloknote/osm-climbing";
  import { getColorFromGrade } from "#lib/data/network/grade.js";
  import type { OsmFeature } from "osm-api";
  import AddImageDialog from "./topo/add-image-dialog.svelte";
  import {
    commonsImageKey,
    directCommonsImage,
    findMatchingImageTag,
    findNextImageTagKey,
    getImagesFromTags,
    getRelatedTreeRoutes,
    getReusableTreeImages,
    parsePath,
    resolveCommonsCategoryImage,
    type CommonsImage,
    type ResolvedImage,
    type RouteOverlayPath,
  } from "./topo/topo-helpers.js";
  import TopoOverlay from "./topo/topo-overlay.svelte";
  import TopoViewer from "./topo/topo-viewer.svelte";
  import plural from "../../locales/plural.js";
  import { i18n } from "#lib/i18n.svelte.js";

  let {
    feature,
    featureSlug,
    embedded = false,
  }: {
    feature: OsmFeature;
    featureSlug: string;
    embedded?: boolean;
  } = $props();
  const appState = getAppState();
  const tags = $derived(feature.tags ?? {});

  const ownImages = $derived(getImagesFromTags(tags));
  const treeRoutes = $derived(getRelatedTreeRoutes(appState.tree, featureSlug));
  const reusableImages = $derived(getReusableTreeImages(appState.tree, featureSlug, ownImages));

  const carouselImages = $derived.by(() => {
    const result: CommonsImage[] = [...ownImages];
    const seen = new Set(ownImages.map((img) => commonsImageKey(img.title)));
    if (treeRoutes.some((r) => r.slug !== featureSlug)) {
      for (const route of treeRoutes) {
        for (const img of getImagesFromTags(route.feature.tags)) {
          const k = commonsImageKey(img.title);
          if (seen.has(k)) continue;
          seen.add(k);
          result.push(img);
        }
      }
    }
    return result;
  });

  let resolvedCategories = $state<Record<string, ResolvedImage | undefined>>({});
  let loadingCategories = $state<Record<string, boolean>>({});
  let ratios = $state<Record<string, number | undefined>>({});
  let failedImages = $state<Record<string, boolean>>({});

  let expandedImage = $state<CommonsImage>();
  let addOpen = $state(false);

  $effect(() => {
    let cancelled = false;
    for (const image of [...carouselImages, ...reusableImages]) {
      if (!/^category:/i.test(image.normalizedTitle)) continue;
      if (resolvedCategories[image.key] || loadingCategories[image.key]) continue;
      loadingCategories[image.key] = true;
      void resolveCommonsCategoryImage(image.title)
        .then((resolved) => {
          if (!cancelled) resolvedCategories[image.key] = resolved;
        })
        .catch(() => {
          if (!cancelled) resolvedCategories[image.key] = undefined;
        })
        .finally(() => {
          if (!cancelled) loadingCategories[image.key] = false;
        });
    }
    return () => {
      cancelled = true;
    };
  });

  /** Route color reusing the map color scheme: grade color when known, else style color (issue #167) */
  function routeColor(routeFeature: OsmFeature): string {
    const routeTags = routeFeature.tags ?? {};
    const grade = getGrade(routeTags)?.v;
    if (grade && grade.scale !== "unknown") return getColorFromGrade(grade.v, grade.scale);
    const style = extractRouteStyle(routeTags);
    return ROUTE_STYLE_COLORS[style ?? ""] ?? "#2563eb";
  }

  function overlayPathsFor(image: CommonsImage): RouteOverlayPath[] {
    const paths: RouteOverlayPath[] = [];
    const seenSlugs = new Set<string>();

    const ownPoints = parsePath(tags[image.pathKey]);
    if (ownPoints.length > 0) {
      seenSlugs.add(featureSlug);
      paths.push({
        slug: featureSlug,
        label: feature.tags?.name ?? "",
        points: ownPoints,
        active: true,
        color: routeColor(feature),
      });
    }

    for (const route of treeRoutes) {
      if (seenSlugs.has(route.slug)) continue;
      const match = findMatchingImageTag(route.feature.tags, image.title);
      if (!match) continue;
      const points = parsePath(route.feature.tags?.[match.pathKey]);
      if (points.length === 0) continue;
      seenSlugs.add(route.slug);
      paths.push({
        slug: route.slug,
        label: route.name,
        points,
        active: route.slug === featureSlug,
        color: routeColor(route.feature),
      });
    }

    return paths;
  }

  function attachImageToFeature(title: string) {
    if (!appState.osmUser.loggedIn) return;
    if (findMatchingImageTag(tags, title)) return;
    const tagKey = findNextImageTagKey(tags);
    appState.setTag(featureSlug, tagKey, title);
  }
</script>

{#snippet imageButton(image: CommonsImage)}
  {@const imageData = directCommonsImage(image, resolvedCategories)}
  {@const ratio = ratios[image.normalizedTitle]}
  {@const paths = ratio ? overlayPathsFor(image) : []}
  <button
    type="button"
    class="group relative flex h-40 w-52 shrink-0 snap-start items-center justify-center overflow-hidden rounded-md border bg-muted text-left transition hover:ring-2 hover:ring-ring sm:h-44 sm:w-56"
    aria-label="Expand image"
    onclick={() => (expandedImage = image)}
  >
    {#if imageData && !failedImages[image.normalizedTitle]}
      <div class="relative inline-flex max-h-full max-w-full" style:aspect-ratio={ratio}>
        <img
          src={imageData.src}
          alt={feature.tags?.name ?? "Climbing image"}
          class="block h-auto max-h-40 w-auto max-w-52 select-none sm:max-h-44 sm:max-w-56"
          onload={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget as HTMLImageElement;
            if (naturalWidth && naturalHeight) ratios[image.normalizedTitle] = naturalWidth / naturalHeight;
          }}
          onerror={() => (failedImages[image.normalizedTitle] = true)}
        />
        {#if ratio}
          <TopoOverlay {ratio} {paths} compact />
        {/if}
      </div>
    {:else if loadingCategories[image.key]}
      <span class="px-3 text-xs text-muted-foreground">Loading…</span>
    {:else}
      <span class="px-3 text-xs text-muted-foreground">Image unavailable</span>
    {/if}
  </button>
{/snippet}

{#if embedded}
  {@const image = carouselImages[0]}
  {#if image}
    {@const imageData = directCommonsImage(image, resolvedCategories)}
    <button
      type="button"
      class="group relative flex aspect-square w-full items-center justify-center overflow-hidden bg-muted text-left"
      aria-label={plural(carouselImages.length, ["Show image", "Show # images"], i18n.locale)}
      onclick={() => (expandedImage = image)}
    >
      {#if imageData && !failedImages[image.normalizedTitle]}
        <img
          src={imageData.src}
          alt={feature.tags?.name ?? "Climbing image"}
          class="h-full w-full object-cover transition group-hover:scale-[1.02]"
          onload={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget as HTMLImageElement;
            if (naturalWidth && naturalHeight) ratios[image.normalizedTitle] = naturalWidth / naturalHeight;
          }}
          onerror={() => (failedImages[image.normalizedTitle] = true)}
        />
      {:else}
        <span class="text-xs text-muted-foreground">Image unavailable</span>
      {/if}
      <span
        class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md bg-background/90 px-2.5 py-1 text-xs font-medium opacity-0 shadow transition group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {plural(carouselImages.length, ["Show image", "Show # images"], i18n.locale)}
      </span>
    </button>
  {:else}
    <button
      type="button"
      class="flex aspect-square w-full flex-col items-center justify-center gap-2 bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
      onclick={() => (addOpen = true)}
    >
      <span class="icon-[lucide--image-plus] size-7" aria-hidden="true"></span>
      <span class="text-xs font-medium">Add image...</span>
    </button>
  {/if}
{:else}
  <section class="flex flex-col gap-2" aria-label="Images">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-sm font-semibold">Images</h2>
    </div>

    <div class="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
      {#each carouselImages as image (image.normalizedTitle)}
        {@render imageButton(image)}
      {/each}

      <button
        type="button"
        class="flex h-40 w-40 shrink-0 cursor-pointer snap-start flex-col items-center justify-center gap-2 rounded-md border border-dashed text-muted-foreground transition hover:border-foreground/40 hover:text-foreground sm:h-44 sm:w-44"
        onclick={() => (addOpen = true)}
      >
        <span aria-hidden="true" class="icon-[lucide--image-plus] shrink-0 size-7"></span>
        <span class="text-xs font-medium">Add image...</span>
      </button>
    </div>
  </section>
{/if}

<TopoViewer
  bind:image={expandedImage}
  imageData={expandedImage ? directCommonsImage(expandedImage, resolvedCategories) : undefined}
  bind:ratio={
    () => (expandedImage ? ratios[expandedImage.normalizedTitle] : undefined),
    (v) => {
      if (expandedImage && v) ratios[expandedImage.normalizedTitle] = v;
    }
  }
  {featureSlug}
  featureName={feature.tags?.name ?? ""}
  canRemoveOwnImage={expandedImage ? ownImages.some((img) => img.key === expandedImage?.key) : false}
  {treeRoutes}
  overlayPaths={expandedImage ? overlayPathsFor(expandedImage) : []}
  images={carouselImages}
  onaddimage={() => {
    expandedImage = undefined;
    addOpen = true;
  }}
/>

<AddImageDialog bind:open={addOpen} {reusableImages} {resolvedCategories} onadd={attachImageToFeature} />
