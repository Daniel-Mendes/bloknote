<script lang="ts">
  import { Axis, Chart, Layer, Point, Spline } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import { ROUTE_STYLE_COLORS, ROUTE_STYLE_LABELS } from "@bloknote/osm-climbing";
  import type { LogbookTickDatum, ProgressionPoint } from "./logbook-stats.js";
  import { gradeProgression } from "./logbook-stats.js";
  import { Select } from "#components/ui/select/index.js";
  import { Button } from "#components/ui/button/index.js";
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
  const styles = $derived([...new Set(progression.points.map((point) => point.style))]);
  let width = $state(0);
  /** Reference → displayed grade, for the y axis labels (issue #398) */
  const refLabels = $derived(new Map(progression.points.map((point) => [point.reference, point.grade])));
  const refTicks = $derived([...new Set(progression.points.map((point) => point.reference))].sort((a, b) => a - b));

  // Zoomable & pannable time axis (issue #406): an undefined view shows every period, otherwise
  // the pair is the inclusive [start, end] index window into the full period list.
  let view = $state<[number, number] | undefined>();
  const allPeriods = $derived(progression.periods);
  const safeView = $derived(
    view && view[0] >= 0 && view[0] <= view[1] && view[1] < allPeriods.length ? view : undefined,
  );
  const periods = $derived(allPeriods.slice(safeView?.[0] ?? 0, (safeView?.[1] ?? allPeriods.length - 1) + 1));
  const visiblePeriods = $derived(new Set(periods));
  const visiblePoints = $derived(progression.points.filter((point) => visiblePeriods.has(point.period)));
  const maximum = $derived(Math.max(1, ...visiblePoints.map((point) => point.reference)));

  /** Plot-area paddings of the Chart below, needed to map pointer positions to period indices */
  const PADDING = { left: 34, right: 12 };

  function periodIndexAt(clientX: number, target: HTMLElement, start: number, span: number): number {
    const rect = target.getBoundingClientRect();
    const plot = Math.max(1, rect.width - PADDING.left - PADDING.right);
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left - PADDING.left) / plot));
    return start + Math.round(ratio * (span - 1));
  }

  function onWheel(event: WheelEvent) {
    if (allPeriods.length < 4) return;
    event.preventDefault();
    const bounds: [number, number] = safeView ?? [0, allPeriods.length - 1];
    const [start, end] = bounds;
    const span = end - start + 1;
    const newSpan = Math.max(3, Math.min(allPeriods.length, Math.round(span * (event.deltaY < 0 ? 0.8 : 1.25))));
    if (newSpan === span) return;
    // Keep the period under the cursor anchored while the window grows or shrinks around it
    const anchor = periodIndexAt(event.clientX, event.currentTarget as HTMLElement, start, span);
    let newStart = Math.round(anchor - ((anchor - start) / Math.max(1, span - 1)) * (newSpan - 1));
    newStart = Math.max(0, Math.min(allPeriods.length - newSpan, newStart));
    view = newSpan === allPeriods.length ? undefined : [newStart, newStart + newSpan - 1];
  }

  let panFrom = $state<{ x: number; start: number } | undefined>();

  function onPanStart(event: PointerEvent) {
    if (!safeView || (event.target as HTMLElement).closest("[role='button']")) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    panFrom = { x: event.clientX, start: safeView[0] };
  }

  function onPanMove(event: PointerEvent) {
    if (!panFrom || !safeView) return;
    const span = safeView[1] - safeView[0] + 1;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const plot = Math.max(1, rect.width - PADDING.left - PADDING.right);
    const shift = Math.round(((panFrom.x - event.clientX) / plot) * span);
    const newStart = Math.max(0, Math.min(allPeriods.length - span, panFrom.start + shift));
    view = [newStart, newStart + span - 1];
  }

  function onPanEnd() {
    panFrom = undefined;
  }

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
  {#if safeView}
    <Button size="xs" variant="ghost" class="h-6" onclick={() => (view = undefined)}>Reset zoom</Button>
  {/if}
  <Select aria-label="Progression interval" class="ms-auto h-7 w-auto text-xs" bind:value={resolution}>
    <option value="month">Monthly</option>
    <option value="year">Yearly</option>
  </Select>
</div>
<div
  class="w-full touch-pan-y select-none {safeView ? (panFrom ? 'cursor-grabbing' : 'cursor-grab') : ''}"
  bind:clientWidth={width}
  role="presentation"
  onwheel={onWheel}
  onpointerdown={onPanStart}
  onpointermove={onPanMove}
  onpointerup={onPanEnd}
  onpointercancel={onPanEnd}
  ondblclick={() => (view = undefined)}
  title="Scroll to zoom, drag to pan, double-click to reset"
>
  {#if width > 0}
    <Chart
      data={visiblePoints}
      x="period"
      y="reference"
      xDomain={periods}
      yDomain={[0, maximum * 1.05]}
      xScale={scaleBand().padding(0.5)}
      yScale={scaleLinear()}
      {width}
      height={190}
      padding={{ top: 8, right: PADDING.right, bottom: 34, left: PADDING.left }}
    >
      {#snippet children()}
        <Layer role="img" aria-label="Maximum grade progression">
          <Axis placement="left" grid rule={false} ticks={refTicks} format={(v) => refLabels.get(v) ?? ""} />
          <Axis placement="bottom" rule={false} />
        {#each styles as style (style)}
          {@const points = visiblePoints.filter((point) => point.style === style)}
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
                  aria-label="Filter {point.grade} {style} logs in {point.period}"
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
