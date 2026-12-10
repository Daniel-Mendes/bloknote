<script lang="ts">
  import { Axis, Chart, Layer, Rect, Text } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import ChartTooltip from "#components/charts/chart-tooltip.svelte";
  import type { CountDatum } from "./logbook-stats.js";

  let {
    data,
    selected,
    label,
    color = "var(--primary)",
    onclick,
    chartHeight,
  }: {
    data: CountDatum[];
    selected?: string;
    label: string;
    color?: string | ((datum: CountDatum) => string);
    onclick: (datum: CountDatum) => void;
    /** Resizable height in px (issue #508); falls back to the natural size */
    chartHeight?: number;
  } = $props();

  const resolvedHeight = $derived(chartHeight ?? 170);

  const maximum = $derived(Math.max(1, ...data.map((datum) => datum.count)));
  let width = $state(0);
  let wrapper = $state<HTMLElement>();

  function choose(datum: CountDatum, event?: KeyboardEvent) {
    if (event && event.key !== "Enter" && event.key !== " ") return;
    event?.preventDefault();
    onclick(datum);
  }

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
      {data}
      x="key"
      y="count"
      xDomain={data.map((datum) => datum.key)}
      yDomain={[0, maximum]}
      xScale={scaleBand().padding(0.25)}
      yScale={scaleLinear()}
      {width}
      height={resolvedHeight}
      padding={{ top: 8, right: 8, bottom: 34, left: 28 }}
    >
    {#snippet children({ context })}
      <Layer role="img" aria-label={label}>
        <Axis placement="left" ticks={maximum <= 5 ? maximum + 1 : 5} grid rule={false} />
        <Axis placement="bottom" format={() => ""} rule={false} />
        {#each data as datum (datum.key)}
          {@const x = context.xScale(datum.key) ?? 0}
          {@const width = context.xScale.bandwidth?.() ?? 0}
          {@const y = context.yScale(datum.count) ?? 0}
          <g
            role="button"
            tabindex="0"
            aria-label="Filter {datum.label}: {datum.count}"
            aria-pressed={selected === datum.key}
            class="group cursor-pointer outline-none"
            onclick={() => choose(datum)}
            onkeydown={(event) => choose(datum, event)}
            onpointerenter={(event) => showTip(datum, event)}
            onpointermove={(event) => showTip(datum, event)}
            onpointerleave={() => (hovered = undefined)}
          >
            <Rect
              {x}
              {y}
              {width}
              height={Math.max(0, (context.yScale(0) ?? 0) - y)}
              rx={2}
              fill={typeof color === "function" ? color(datum) : color}
              opacity={selected === datum.key ? 1 : 0.78}
              class="transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            />
            {#if datum.count > 0 && (context.yScale(0) ?? 0) - y > 14}
              <Text
                x={x + width / 2}
                y={y + 3}
                verticalAnchor="start"
                textAnchor="middle"
                fontSize={10}
                value={String(datum.count)}
                class="pointer-events-none fill-background font-semibold"
              />
            {/if}
            <text
              x={x + width / 2}
              y={(context.yScale(0) ?? 0) + 18}
              text-anchor="middle"
              class="fill-muted-foreground text-[9px] capitalize"
            >
              {datum.label}
            </text>
          </g>
        {/each}
      </Layer>
    {/snippet}
  </Chart>
  {/if}
  {#if hovered}
    <ChartTooltip x={tipX} y={tipY}>
      <p class="font-medium">{hovered.label}</p>
      <p class="text-muted-foreground">{hovered.count} {label.toLowerCase()}</p>
    </ChartTooltip>
  {/if}
</div>
