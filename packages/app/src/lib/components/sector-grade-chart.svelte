<script lang="ts">
  import { Chart, Layer, Axis, Rect, Text } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import {
    bucketizeGradeDistribution,
    STAT_STYLE_COLORS,
    type GradeDistributionBucket,
    type StatStyleKey,
  } from "@bloknote/osm-climbing";

  /** Minimum rendered width of one bucket: the bar and its labels stay readable */
  const MIN_BUCKET_WIDTH = 32;
  const padding = { top: 14, right: 10, bottom: 28, left: 30 };

  let {
    label,
    count,
    styles,
    distribution,
  }: {
    label: string;
    count: number;
    /** Climbing styles of the family, in stacking order (bottom to top) */
    styles: StatStyleKey[];
    /** The whole grade distribution of the sector; the component trims and buckets it */
    distribution: GradeDistributionBucket[];
  } = $props();

  let width = $state(0);
  // Never scrollable: the number of buckets adapts to the available width (issue #299)
  const maxBuckets = $derived(Math.max(3, Math.floor((width - padding.left - padding.right) / MIN_BUCKET_WIDTH)));

  const groups = $derived.by(() =>
    bucketizeGradeDistribution(distribution, maxBuckets).map((group) => {
      const counts = new Map<StatStyleKey, number>();
      for (const member of group.members) {
        for (const style of styles) {
          const c = member.byStyle[style] ?? 0;
          if (c > 0) counts.set(style, (counts.get(style) ?? 0) + c);
        }
      }
      let y0 = 0;
      const segments = styles.flatMap((style) => {
        const c = counts.get(style) ?? 0;
        if (c === 0) return [];
        const seg = { style, count: c, y0, y1: y0 + c, color: STAT_STYLE_COLORS[style] };
        y0 += c;
        return [seg];
      });
      return { label: group.label, total: y0, segments };
    }),
  );

  const maxCount = $derived(Math.max(1, ...groups.map((g) => g.total)));
</script>

<div class="flex flex-col gap-1">
  <p class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
    {#if styles.length === 1}
      <span class="size-2.5 rounded-xs" style:background-color={STAT_STYLE_COLORS[styles[0]!]}></span>
    {/if}
    {label}
    <span class="font-normal">({count})</span>
  </p>
  <div class="h-[170px] w-full" bind:clientWidth={width}>
    <Chart
      data={groups}
      height={170}
      x="label"
      y="total"
      xScale={scaleBand().padding(0.22)}
      yScale={scaleLinear()}
      yDomain={[0, maxCount]}
      {padding}
    >
      {#snippet children({ context })}
        <Layer>
          <Axis placement="left" ticks={Math.min(4, maxCount)} grid rule />
          <Axis placement="bottom" rule />
          {#each groups as bucket (bucket.label)}
            {@const x = context.xScale(bucket.label) ?? 0}
            {@const bw = context.xScale.bandwidth?.() ?? 16}
            {#each bucket.segments as seg (seg.style)}
              {@const yTop = context.yScale(seg.y1)}
              {@const yBot = context.yScale(seg.y0)}
              <Rect {x} y={yTop} width={bw} height={Math.max(1, yBot - yTop)} fill={seg.color} rx={1} />
            {/each}
            {#if bucket.total > 0}
              <Text
                x={x + bw / 2}
                y={context.yScale(bucket.total) - 4}
                textAnchor="middle"
                fontSize={10}
                value={String(bucket.total)}
                class="fill-muted-foreground"
              />
            {/if}
          {/each}
        </Layer>
      {/snippet}
    </Chart>
  </div>
</div>
