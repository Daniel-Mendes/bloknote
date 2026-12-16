<script lang="ts">
  import { Axis, Chart, Layer, Rect, Text } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import type { BasicOsmType } from "@bloknote/common";
  import plural from "../../../locales/plural.js";
  import { atproto, sameElementRef } from "#lib/data/network/atproto.svelte.js";
  import { fetchOsmTicksBatch, type AggregatorTick } from "#lib/data/network/aggregator.js";

  // The activity tab of an area (issue #574): the community sends of its member routes, queried
  // from the aggregator in one batch. The data is not part of the local dataset, so the tab is
  // unavailable offline.
  let { refs }: { refs: { type: BasicOsmType; id: number }[] } = $props();

  const localTicks = $derived(
    atproto.ticks.filter((t) => t.subject && refs.some((r) => sameElementRef(t.subject, r))),
  );
  const remote = $derived(fetchOsmTicksBatch(refs.filter((r) => r.id > 0)));

  let remoteTicks = $state<AggregatorTick[] | undefined>();
  let unavailable = $state(false);
  $effect(() => {
    remote?.then((t) => {
      // undefined means the aggregator could not be reached (offline, or not deployed yet)
      unavailable = t === undefined;
      remoteTicks = t ?? [];
    });
  });

  const counts = $derived.by(() => {
    const rows = [
      ...localTicks.map((t) => ({ outcome: t.outcome, date: t.climbedAt ?? t.createdAt })),
      ...(remoteTicks ?? []).map((t) => ({ outcome: t.outcome, date: t.climbed_at ?? t.created_at })),
    ];
    return {
      sends: rows.filter((r) => r.outcome !== "attempt").length,
      attempts: rows.filter((r) => r.outcome === "attempt").length,
      rows,
    };
  });

  /** Sends per season (issue #574): months 11,0,1 are winter, 2,3,4 spring, and so on */
  const SEASONS = ["Winter", "Spring", "Summer", "Autumn"] as const;

  const bySeason = $derived.by(() => {
    const buckets = [0, 0, 0, 0];
    for (const row of counts.rows) {
      if (!row.date || row.outcome === "attempt") continue;
      buckets[Math.floor(((new Date(row.date).getUTCMonth() + 1) % 12) / 3)]! += 1;
    }
    return SEASONS.map((label, i) => ({ key: label, label, count: buckets[i]! }));
  });

  const maximum = $derived(Math.max(1, ...bySeason.map((season) => season.count)));
  let width = $state(0);
</script>

{#if unavailable}
  <p class="py-2 text-sm text-muted-foreground">
    The community activity is not available offline: it is queried from the shared ascent index.
  </p>
{:else}
  <div class="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
    <p>
      <span class="text-xl font-semibold">{counts.sends}</span>
      {plural(counts.sends, ["send", "sends"])} logged
      {#if counts.attempts > 0}
        <span class="text-muted-foreground">· {counts.attempts} {plural(counts.attempts, ["attempt", "attempts"])}</span>
      {/if}
    </p>
    <p class="text-xs text-muted-foreground">Across the mapped routes of this place.</p>
  </div>

  <div class="w-full" bind:clientWidth={width}>
    {#if width > 0 && counts.sends > 0}
      <Chart
        data={bySeason}
        x="key"
        y="count"
        xDomain={bySeason.map((season) => season.key)}
        yDomain={[0, maximum]}
        xScale={scaleBand().padding(0.25)}
        yScale={scaleLinear()}
        {width}
        height={180}
        padding={{ top: 8, right: 8, bottom: 26, left: 28 }}
      >
        {#snippet children({ context })}
          <Layer role="img" aria-label="Sends by season">
            <Axis placement="left" ticks={maximum <= 5 ? maximum + 1 : 5} grid rule={false} />
            {#each bySeason as season (season.key)}
              {@const x = context.xScale(season.key)}
              {@const bandWidth = context.xScale.bandwidth?.() ?? 0}
              {@const y = context.yScale(season.count)}
              {@const height = (context.yScale(0) ?? 0) - y}
              <g role="img" aria-label="{season.label}: {season.count} sends">
                <Rect {x} {y} width={bandWidth} height={height} rx={3} fill="var(--primary)" opacity={season.count ? 0.9 : 0.15} />
                {#if season.count > 0}
                  <Text
                    x={(x ?? 0) + bandWidth / 2}
                    y={y - 4}
                    textAnchor="middle"
                    fontSize={11}
                    fill="var(--muted-foreground)"
                  >
                    {season.count}
                  </Text>
                {/if}
              </g>
            {/each}
          </Layer>
        {/snippet}
      </Chart>
    {:else if counts.sends === 0 && remoteTicks !== undefined}
      <p class="py-2 text-sm text-muted-foreground">No community sends logged on these routes yet.</p>
    {/if}
  </div>
{/if}