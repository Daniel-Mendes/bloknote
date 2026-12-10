<script lang="ts">
  import { Chart, Layer, Rect } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import { ROUTE_STYLE_COLORS } from "@bloknote/osm-climbing";
  import ChartTooltip from "#components/charts/chart-tooltip.svelte";
  import type { CountDatum } from "./logbook-stats.js";

  let {
    data,
    selected,
    onclick,
    chartHeight,
  }: {
    data: CountDatum[];
    selected?: string;
    onclick: (datum: CountDatum) => void;
    /** Resizable height in px (issue #508); falls back to the natural size */
    chartHeight?: number;
  } = $props();
  const resolvedHeight = $derived(chartHeight ?? 34);
  const total = $derived(Math.max(1, data.reduce((sum, datum) => sum + datum.count, 0)));
  const segments = $derived.by(() => {
    let offset = 0;
    return data.map((datum) => {
      const segment = { ...datum, start: offset, end: offset + datum.count };
      offset = segment.end;
      return segment;
    });
  });
  let width = $state(0);
  let wrapper = $state<HTMLElement>();

  // Hover tooltip (issue #485): follows the pointer inside the chart wrapper
  let hovered = $state<CountDatum>();
  let tipX = $state(0);
  let tipY = $state(0);

  function showTip(datum: CountDatum, event: PointerEvent) {
    if (!wrapper) return;
    hovered = datum;
    const rect = wrapper.getBoundingClientRect();
    tipX = Math.min(Math.max(event.clientX - rect.left, 48), Math.max(48, width - 48));
    tipY = event.clientY - rect.top - 10;
  }
</script>

<div class="relative w-full" bind:clientWidth={width} bind:this={wrapper}>
  {#if width > 0}
    <Chart
      data={segments}
      x="start"
      y="row"
      xDomain={[0, total]}
      yDomain={["all"]}
      xScale={scaleLinear()}
      yScale={scaleBand()}
      height={resolvedHeight}
      {width}
      padding={{ top: 2, right: 0, bottom: 2, left: 0 }}
    >
      {#snippet children({ context })}
        <Layer role="img" aria-label="Climbing styles">
          {#each segments as segment (segment.key)}
            <g
              role="button"
              tabindex="0"
              aria-label="Filter {segment.label}: {segment.count}"
              aria-pressed={selected === segment.key}
              class="cursor-pointer outline-none"
              onclick={() => onclick(segment)}
              onkeydown={(event) => {
                if (event.key === "Enter" || event.key === " ") onclick(segment);
              }}
              onpointerenter={(event) => showTip(segment, event)}
              onpointermove={(event) => showTip(segment, event)}
              onpointerleave={() => (hovered = undefined)}
            >
              <Rect
                x={context.xScale(segment.start)}
                y={context.yScale("all")}
                width={(context.xScale(segment.end) ?? 0) - (context.xScale(segment.start) ?? 0)}
                height={context.yScale.bandwidth?.()}
                fill={ROUTE_STYLE_COLORS[segment.key as keyof typeof ROUTE_STYLE_COLORS] ?? "var(--muted-foreground)"}
                opacity={selected === segment.key ? 1 : 0.8}
              />
            </g>
          {/each}
        </Layer>
      {/snippet}
    </Chart>
  {/if}
  {#if hovered}
    <ChartTooltip x={tipX} y={tipY}>
      <p class="font-medium capitalize">{hovered.label}</p>
      <p class="text-muted-foreground">{hovered.count} logs · {Math.round((hovered.count / total) * 100)}%</p>
    </ChartTooltip>
  {/if}
</div>
<div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
  {#each data as datum (datum.key)}
    <span><span class="font-medium text-foreground">{datum.count}</span> {datum.label}</span>
  {/each}
</div>
