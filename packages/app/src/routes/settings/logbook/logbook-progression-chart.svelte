<script lang="ts">
  import { Axis, Chart, Layer, Point, Spline } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import { ROUTE_STYLE_COLORS, ROUTE_STYLE_LABELS } from "@bloknote/osm-climbing";
  import type { LogbookTickDatum, ProgressionPoint } from "./logbook-stats.js";
  import { gradeProgression } from "./logbook-stats.js";
  import { Select } from "#components/ui/select/index.js";
  import type { LogbookFilter } from "./logbook-filter.js";

  let {
    data,
    filter,
    onclick,
  }: {
    data: LogbookTickDatum[];
    filter?: LogbookFilter;
    onclick: (point: ProgressionPoint) => void;
  } = $props();

  let resolution = $state<"month" | "year">("month");
  const progression = $derived(gradeProgression(data, resolution));
  const maximum = $derived(Math.max(1, ...progression.points.map((point) => point.reference)));
  const styles = $derived([...new Set(progression.points.map((point) => point.style))]);
  let width = $state(0);
  /** Reference → displayed grade, for the y axis labels (issue #398) */
  const refLabels = $derived(new Map(progression.points.map((point) => [point.reference, point.grade])));
  const refTicks = $derived([...new Set(progression.points.map((point) => point.reference))].sort((a, b) => a - b));

  function color(style: string): string {
    return ROUTE_STYLE_COLORS[style as keyof typeof ROUTE_STYLE_COLORS] ?? "var(--primary)";
  }
</script>

<div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
  {#each styles as style (style)}
    <span class="inline-flex items-center gap-1">
      <span class="size-2.5 rounded-xs" style:background-color={color(style)}></span>
      {ROUTE_STYLE_LABELS[style as keyof typeof ROUTE_STYLE_LABELS] ?? style}
    </span>
  {/each}
  <Select aria-label="Progression interval" class="ms-auto h-7 w-auto text-xs" bind:value={resolution}>
    <option value="month">Monthly</option>
    <option value="year">Yearly</option>
  </Select>
</div>
<div class="w-full" bind:clientWidth={width}>
  {#if width > 0}
    <Chart
      data={progression.points}
      x="period"
      y="reference"
      xDomain={progression.periods}
      yDomain={[0, maximum * 1.05]}
      xScale={scaleBand().padding(0.5)}
      yScale={scaleLinear()}
      {width}
      height={190}
      padding={{ top: 8, right: 12, bottom: 34, left: 34 }}
    >
      {#snippet children()}
        <Layer role="img" aria-label="Maximum grade progression">
          <Axis placement="left" grid rule={false} ticks={refTicks} format={(v) => refLabels.get(v) ?? ""} />
          <Axis placement="bottom" rule={false} />
        {#each styles as style (style)}
          {@const points = progression.points.filter((point) => point.style === style)}
          <Spline data={points} stroke={color(style)} class="fill-none stroke-2" />
          {#each points as point (`${point.period}:${point.style}`)}
            <Point d={point}>
              {#snippet children({ x, y })}
                {@const selected =
                  filter?.kind === "period" &&
                  filter.value === point.period &&
                  filter.style === point.style}
                <circle
                  cx={x}
                  cy={y}
                  r={selected ? 5 : 3.5}
                  fill={color(style)}
                  class="cursor-pointer stroke-background stroke-2"
                  role="button"
                  tabindex="0"
                  aria-label="Filter {point.grade} {style} ticks in {point.period}"
                  aria-pressed={selected}
                  onclick={() => onclick(point)}
                  onkeydown={(event) => {
                    if (event.key === "Enter" || event.key === " ") onclick(point);
                  }}
                >
                  <title>{point.grade} · {ROUTE_STYLE_LABELS[style as keyof typeof ROUTE_STYLE_LABELS] ?? style}</title>
                </circle>
              {/snippet}
            </Point>
          {/each}
        {/each}
      </Layer>
    {/snippet}
    </Chart>
  {/if}
</div>
