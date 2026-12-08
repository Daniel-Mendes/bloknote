<script lang="ts">
  import { Axis, Chart, Layer, Point } from "layerchart/svg";
  import { scaleLinear, scaleUtc } from "d3-scale";
  import { ascentColor, type SendPoint } from "./logbook-stats.js";

  let {
    points,
    onclick,
  }: {
    points: SendPoint[];
    onclick: (point: SendPoint) => void;
  } = $props();

  let width = $state(0);

  /** UTC dates for the time axis */
  const data = $derived(points.map((point) => ({ ...point, date: new Date(`${point.date}T12:00:00Z`) })));
  const ascents = $derived([...new Set(data.map((point) => point.ascent))]);
  const domain = $derived(
    data.length > 0 ? ([data[0]!.date, data.at(-1)!.date] as [Date, Date]) : ([new Date(), new Date()] as [Date, Date]),
  );
  const maximum = $derived(Math.max(1, ...data.map((point) => point.reference)));
  /** Reference → displayed grade, for the y axis labels (issue #398) */
  const refLabels = $derived(new Map(data.map((point) => [point.reference, point.grade])));
  const refTicks = $derived([...new Set(data.map((point) => point.reference))].sort((a, b) => a - b));
</script>
<div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
  {#each ascents as ascent (ascent)}
    <span class="inline-flex items-center gap-1">
      <span class="size-2.5 rounded-xs" style:background-color={ascentColor(ascent)}></span>
      {ascent}
    </span>
  {/each}
</div>
<div class="w-full select-none" bind:clientWidth={width} role="presentation">
  {#if width > 0 && data.length > 0}
    <Chart
      {data}
      x="date"
      y="reference"
      xDomain={domain}
      yDomain={[0, maximum * 1.05]}
      xScale={scaleUtc()}
      yScale={scaleLinear()}
      {width}
      height={190}
      padding={{ top: 8, right: 12, bottom: 34, left: 34 }}
    >
      {#snippet children()}
        <Layer role="img" aria-label="Sends over time">
          <Axis placement="left" grid rule={false} ticks={refTicks} format={(v) => refLabels.get(v) ?? ""} />
          <Axis placement="bottom" rule={false} />
          {#each data as point, i (i)}
            <Point d={point}>
              {#snippet children({ x, y })}
                <circle
                  cx={x}
                  cy={y}
                  r={3.5}
                  fill={ascentColor(point.ascent)}
                  class="cursor-pointer stroke-background stroke-2"
                  role="button"
                  tabindex="0"
                  aria-label="{point.grade} {point.ascent} on {point.date}"
                  onclick={() => onclick({ ...point, date: point.date.toISOString().slice(0, 10) })}
                  onkeydown={(event) => {
                    if (event.key === "Enter" || event.key === " ")
                      onclick({ ...point, date: point.date.toISOString().slice(0, 10) });
                  }}
                >
                  <title>{point.grade} · {point.ascent}</title>
                </circle>
              {/snippet}
            </Point>
          {/each}
        </Layer>
      {/snippet}
    </Chart>
  {/if}
</div>
