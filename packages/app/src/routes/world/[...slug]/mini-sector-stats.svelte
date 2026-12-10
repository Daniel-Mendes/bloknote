<script lang="ts">
  import { Chart, Layer, Rect } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import type { SectorStats } from "@bloknote/osm-climbing";

  let { slug }: { slug: string } = $props();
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

  const bins = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const discipline of stats?.disciplines ?? []) {
      for (const style of discipline.styles) {
        for (const [rank, count] of Object.entries(style.grades)) {
          counts.set(rank, (counts.get(rank) ?? 0) + count);
        }
      }
    }
    return [...counts].sort(([a], [b]) => Number(a) - Number(b)).map(([rank, count]) => ({ rank, count }));
  });
  const maximum = $derived(Math.max(1, ...bins.map((bin) => bin.count)));
</script>

{#if bins.length > 0}
  <div class="flex items-center gap-1.5">
    <Chart
      data={bins}
      x="rank"
      y="count"
      xDomain={bins.map((bin) => bin.rank)}
      yDomain={[0, maximum]}
      xScale={scaleBand().paddingInner(0.18)}
      yScale={scaleLinear()}
      width={96}
      height={26}
      padding={0}
    >
      {#snippet children({ context })}
        <Layer role="img" aria-label="{stats?.total ?? 0} climbs by difficulty">
          {#each bins as bin (bin.rank)}
            {@const x = context.xScale(bin.rank) ?? 0}
            {@const y = context.yScale(bin.count) ?? 0}
            <Rect
              {x}
              {y}
              width={context.xScale.bandwidth?.() ?? 0}
              height={Math.max(1, (context.yScale(0) ?? 0) - y)}
              rx={1}
              class="fill-primary/70"
            />
          {/each}
        </Layer>
      {/snippet}
    </Chart>
    <span class="text-xs tabular-nums text-muted-foreground">{stats?.total ?? 0}</span>
  </div>
{/if}
