<script lang="ts">
  import { Chart, Layer, Rect } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import type { SectorStats } from "@bloknote/osm-climbing";

  let {
    slug,
    onmouseenter,
    onmouseleave,
  }: {
    slug: string;
    onmouseenter?: (event: MouseEvent) => void;
    onmouseleave?: (event: MouseEvent) => void;
  } = $props();

  let stats = $state.raw<SectorStats>();

  $effect(() => {
    const target = slug;
    stats = localDb.cachedSubtreeStats(target)?.stats;
    if (!localDb.ready) return;
    let cancelled = false;
    localDb
      .getSubtreeStats(target)
      .then((result) => {
        if (!cancelled) stats = result.stats;
      })
      .catch((error: unknown) => console.error("Failed to load mini climbing statistics:", error));
    return () => {
      cancelled = true;
    };
  });

  // Fixed shared axis (issue #502): grades are aggregated into the same reference-rank bands for
  // every chart, so all bars have the same width and position from row to row. The axis spans
  // 0..120, covering every route and boulder scale (DIFFICULTY_RANGE max, with headroom).
  const BAND_SIZE = 5;
  const BAND_COUNT = 24;
  const BANDS = Array.from({ length: BAND_COUNT }, (_, band) => band);

  const bins = $derived.by(() => {
    const counts = new Array<number>(BAND_COUNT).fill(0);
    for (const discipline of stats?.disciplines ?? []) {
      for (const style of discipline.styles) {
        for (const [rank, count] of Object.entries(style.grades)) {
          const band = Math.floor(Number(rank) / BAND_SIZE);
          if (band >= 0 && band < BAND_COUNT) counts[band] = (counts[band] ?? 0) + count;
        }
      }
    }
    return counts.map((count, band) => ({ band, count }));
  });
  const maximum = $derived(Math.max(1, ...bins.map((bin) => bin.count)));
</script>

{#if bins.some((bin) => bin.count > 0)}
  <div class="flex items-center gap-1.5" role="group" aria-label="Climbs by difficulty" {onmouseenter} {onmouseleave}>
    <Chart
      data={bins}
      x="band"
      y="count"
      xDomain={BANDS}
      yDomain={[0, maximum]}
      xScale={scaleBand().paddingInner(0.18)}
      yScale={scaleLinear()}
      width={96}
      height={26}
      padding={0}
    >
      {#snippet children({ context })}
        <Layer role="img" aria-label="{stats?.total ?? 0} climbs by difficulty">
          {#each bins as bin (bin.band)}
            {#if bin.count > 0}
              {@const x = context.xScale(bin.band) ?? 0}
              {@const y = context.yScale(bin.count) ?? 0}
              <Rect
                {x}
                {y}
                width={context.xScale.bandwidth?.() ?? 0}
                height={Math.max(1, (context.yScale(0) ?? 0) - y)}
                rx={1}
                class="fill-primary/70"
              />
            {/if}
          {/each}
        </Layer>
      {/snippet}
    </Chart>
    <span class="text-xs tabular-nums text-muted-foreground">{stats?.total ?? 0}</span>
  </div>
{/if}
