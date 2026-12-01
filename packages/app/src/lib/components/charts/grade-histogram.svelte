<script lang="ts">
  import { Axis, Chart, Layer, Rect, Text } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import {
    countInGradeBin,
    getGradeBins,
    STAT_STYLE_COLORS,
    STAT_STYLE_LABELS,
    type GradeBin,
    type StatDisciplineSummary,
    type StatStyleKey,
  } from "@bloknote/osm-climbing";
  import type { ScaleId } from "@bloknote/holy-grade";

  let {
    stats,
    scale,
    label,
    selectedBin,
    selectedStyle,
    onselect,
  }: {
    stats: StatDisciplineSummary;
    scale: ScaleId;
    label: string;
    selectedBin?: string;
    selectedStyle?: StatStyleKey;
    onselect: (bin: GradeBin, style?: StatStyleKey, count?: number) => void;
  } = $props();

  const bins = $derived(getGradeBins(scale));
  const segments = $derived.by(() => {
    const result: {
      bin: GradeBin;
      binId: string;
      style: StatStyleKey;
      count: number;
      bottom: number;
      top: number;
    }[] = [];
    for (const bin of bins) {
      let bottom = 0;
      for (const style of stats.styles) {
        const count = countInGradeBin(stats, bin, style.style);
        if (count === 0) continue;
        result.push({ bin, binId: bin.id, style: style.style, count, bottom, top: bottom + count });
        bottom += count;
      }
    }
    return result;
  });
  const maximum = $derived(Math.max(1, ...bins.map((bin) => countInGradeBin(stats, bin))));
  const height = 190;
  const padding = { top: 10, right: 8, bottom: 38, left: 30 };
  const xDomain = $derived(bins.map((bin) => bin.id));
  const labelById = $derived(new Map(bins.map((bin) => [bin.id, bin.label])));
  let width = $state(0);

  function choose(bin: GradeBin, style?: StatStyleKey, count = 0, event?: KeyboardEvent) {
    if (count === 0) return;
    if (event && event.key !== "Enter" && event.key !== " ") return;
    event?.preventDefault();
    onselect(bin, style, count);
  }
</script>

<figure class="flex min-w-0 flex-col gap-2" aria-label="{label} grade distribution">
  <figcaption class="flex items-baseline justify-between gap-2">
    <span class="text-sm font-semibold">{label}</span>
    <span class="text-xs text-muted-foreground">{stats.total} climbs · {scale}</span>
  </figcaption>
  <div class="w-full min-w-0" bind:clientWidth={width}>
    {#if width > 0}
      <Chart
        data={segments}
        x="binId"
        y="top"
        yDomain={[0, maximum]}
        xDomain={xDomain}
        xScale={scaleBand().paddingInner(0.24).paddingOuter(0.12)}
        yScale={scaleLinear()}
        {height}
        {width}
        {padding}
      >
        {#snippet children({ context })}
          <Layer role="img" aria-label="{label} climbs by {scale} grade">
            <Axis placement="left" ticks={maximum <= 5 ? maximum + 1 : 5} grid rule={false} />
            <Axis placement="bottom" format={() => ""} rule />
            {#each bins as bin (bin.id)}
              {@const x = context.xScale(bin.id) ?? 0}
              {@const barWidth = context.xScale.bandwidth?.() ?? 0}
              {@const binCount = countInGradeBin(stats, bin)}
              {@const allSelected = selectedBin === bin.id && selectedStyle === undefined}
              <g
                role="button"
                tabindex={binCount > 0 ? 0 : -1}
                aria-disabled={binCount === 0}
                aria-label="Filter all {labelById.get(bin.id)} {label.toLowerCase()}"
                aria-pressed={allSelected}
                class="group cursor-pointer outline-none"
                onclick={() => choose(bin, undefined, binCount)}
                onkeydown={(event) => choose(bin, undefined, binCount, event)}
              >
                <title>Show all {labelById.get(bin.id)} climbs in this place</title>
                <Rect
                  x={x - 4}
                  y={context.yScale(maximum) ?? 0}
                  width={barWidth + 8}
                  height={(context.yScale(0) ?? 0) - (context.yScale(maximum) ?? 0)}
                  rx={3}
                  class={allSelected
                    ? "fill-accent/50"
                    : "fill-transparent transition-colors group-hover:fill-accent/40 group-focus-visible:fill-accent/40"}
                />
                <text
                  x={x + barWidth / 2}
                  y={(context.yScale(0) ?? 0) + 19}
                  text-anchor="middle"
                  class="fill-muted-foreground group-hover:fill-foreground group-hover:underline"
                  font-size="10"
                >
                  {labelById.get(bin.id)}
                </text>
              </g>
            {/each}
            {#each segments as segment (`${segment.bin.id}:${segment.style}`)}
              {@const x = context.xScale(segment.bin.id) ?? 0}
              {@const barWidth = context.xScale.bandwidth?.() ?? 0}
              {@const y = context.yScale(segment.top) ?? 0}
              {@const segmentBottom = context.yScale(segment.bottom) ?? y}
              {@const selected = selectedBin === segment.bin.id && selectedStyle === segment.style}
              <g
                role="button"
                tabindex="0"
                aria-label="{segment.count} {STAT_STYLE_LABELS[segment.style]} climbs at {segment.bin.label}"
                aria-pressed={selected}
                class="group cursor-pointer outline-none"
                onclick={() => choose(segment.bin, segment.style, segment.count)}
                onkeydown={(event) => choose(segment.bin, segment.style, segment.count, event)}
              >
                <title>{segment.count} {STAT_STYLE_LABELS[segment.style]} · {segment.bin.label}</title>
                <Rect
                  {x}
                  {y}
                  width={barWidth}
                  height={Math.max(1, segmentBottom - y)}
                  rx={2}
                  fill={STAT_STYLE_COLORS[segment.style]}
                  opacity={selected ? 1 : 0.82}
                  class="transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                />
                {#if segment.count >= 2 && segmentBottom - y >= 18}
                  <Text
                    x={x + barWidth / 2}
                    y={y + (segmentBottom - y) / 2}
                    verticalAnchor="middle"
                    textAnchor="middle"
                    fontSize={10}
                    value={String(segment.count)}
                    class="pointer-events-none fill-background font-semibold"
                  />
                {/if}
              </g>
            {/each}
          </Layer>
        {/snippet}
      </Chart>
    {/if}
  </div>
</figure>
