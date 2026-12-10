<script lang="ts">
  import { Chart, Layer, Rect } from "layerchart/svg";
  import { scaleBand } from "d3-scale";
  import type { LogbookTickDatum } from "./logbook-stats.js";
  import { ascentColor, calendarDays } from "./logbook-stats.js";
  import { Button } from "#components/ui/button/index.js";

  let {
    data,
    selected,
    selectedRange,
    onclick,
    onrange,
  }: {
    data: LogbookTickDatum[];
    selected?: string;
    /** "YYYY-MM-DD/YYYY-MM-DD" range to highlight (issue #406) */
    selectedRange?: string;
    onclick: (day: string) => void;
    /** Committed when the drag spans more than one day (issue #406) */
    onrange: (start: string, end: string) => void;
  } = $props();

  /** How many whole years back the shown window ends (issue #406) */
  let yearOffset = $state(0);
  const days = $derived(calendarDays(data, new Date(), yearOffset));
  const max = $derived(Math.max(1, ...days.map((day) => day.count)));
  const weeks = $derived([...new Set(days.map((day) => day.week))]);
  let width = $state(0);

  const [rangeStart, rangeEnd] = $derived((selectedRange ?? "").split("/") as string[]);

  function covers(key: string): boolean {
    if (!rangeStart || !rangeEnd) return false;
    return key >= rangeStart && key <= rangeEnd;
  }

  // Drag range selection (issue #406): pointerdown starts the range, moving over other days
  // extends it, releasing commits it. A drag that stays on one day is a plain day click.
  let dragAnchor = $state<string>();
  let dragEdge = $state<string>();

  function pointerDown(day: (typeof days)[number], event: PointerEvent) {
    if (event.button !== 0) return;
    dragAnchor = day.key;
    dragEdge = day.key;
  }

  function pointerEnter(day: (typeof days)[number]) {
    if (!dragAnchor) return;
    dragEdge = day.key;
  }

  const dragStart = $derived(
    dragAnchor && dragEdge ? (dragAnchor < dragEdge ? dragAnchor : dragEdge) : undefined,
  );
  const dragEnd = $derived(
    dragAnchor && dragEdge ? (dragAnchor < dragEdge ? dragEdge : dragAnchor) : undefined,
  );

  function commitDrag() {
    if (!dragAnchor || !dragEdge) return;
    const [start, end] = dragAnchor < dragEdge ? [dragAnchor, dragEdge] : [dragEdge, dragAnchor];
    if (start === end) {
      const day = days.find((d) => d.key === start);
      if (day && day.count > 0) onclick(day.key);
    } else {
      onrange(start, end);
    }
    dragAnchor = undefined;
    dragEdge = undefined;
  }

  function opacity(count: number): number {
    return count ? 0.3 + (count / max) * 0.7 : 0.08;
  }

  /** Semi-transparent pie of the day's ascent styles, drawn over the activity square (issue #493) */
  function pieSlice(cx: number, cy: number, r: number, start: number, end: number): string {
    const x0 = cx + r * Math.cos(start);
    const y0 = cy + r * Math.sin(start);
    const x1 = cx + r * Math.cos(end);
    const y1 = cy + r * Math.sin(end);
    const large = end - start > Math.PI ? 1 : 0;
    return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} Z`;
  }
</script>

<div class="flex items-center justify-between gap-2">
  <p class="text-[11px] text-muted-foreground">
    Darker squares mean more logs; the pie shows the ascent styles. Drag to select a date range.
  </p>
  <div class="flex items-center gap-1">
    <span class="text-[11px] tabular-nums text-muted-foreground">
      {days[0]!.key.slice(0, 4)} – {days.at(-1)!.key.slice(0, 4)}
    </span>
    <Button size="xs" variant="ghost" aria-label="One year back" onclick={() => yearOffset++}>
      <span class="icon-[lucide--chevron-left] size-3.5"></span>
    </Button>
    <Button size="xs" variant="ghost" aria-label="One year forward" disabled={yearOffset === 0} onclick={() => yearOffset--}>
      <span class="icon-[lucide--chevron-right] size-3.5"></span>
    </Button>
  </div>
</div>
<div class="w-full pb-1" bind:clientWidth={width}>
  {#if width > 0}
    <Chart
      data={days}
      x="week"
      y="weekday"
      xDomain={weeks}
      yDomain={[0, 1, 2, 3, 4, 5, 6]}
      xScale={scaleBand().paddingInner(0.18)}
      yScale={scaleBand().paddingInner(0.18)}
      {width}
      height={118}
      padding={{ top: 8, right: 6, bottom: 8, left: 0 }}
    >
    {#snippet children({ context })}
      <Layer role="img" aria-label="Climbing activity over the last year">
        {#each days as day (day.key)}
          {@const active = selected === day.key}
          {@const dragged =
            dragStart !== undefined && dragEnd !== undefined && day.key >= dragStart && day.key <= dragEnd}
          {@const inSelection = dragged || covers(day.key)}
          <g
            role="button"
            tabindex={day.count > 0 ? 0 : -1}
            aria-label="Filter {day.key}: {day.count} logs"
            aria-pressed={active || inSelection}
            onpointerdown={(event) => pointerDown(day, event)}
            onpointerenter={() => pointerEnter(day)}
            onkeydown={(event) => {
              if (day.count > 0 && (event.key === "Enter" || event.key === " ")) onclick(day.key);
            }}
            class={day.count > 0 ? "cursor-pointer outline-none" : "outline-none"}
          >
            <title>{day.key}: {day.count}</title>
            <Rect
              x={context.xScale(day.week)}
              y={context.yScale(day.weekday)}
              width={context.xScale.bandwidth?.()}
              height={context.yScale.bandwidth?.()}
              rx={2}
              fill="var(--primary)"
              opacity={active || inSelection ? 1 : opacity(day.count)}
              stroke={active || inSelection ? "var(--foreground)" : undefined}
              stroke-width={1}
            />
            {#if day.kinds.length > 0}
              <!-- Pie of the day's ascent styles, in the colors of the ascent bar chart (issue #493) -->
              {@const cell = Math.min(context.xScale.bandwidth?.() ?? 0, context.yScale.bandwidth?.() ?? 0)}
              {@const r = Math.max(0, cell / 2 - 1)}
              {@const cx = context.xScale(day.week) + (context.xScale.bandwidth?.() ?? 0) / 2}
              {@const cy = context.yScale(day.weekday) + (context.yScale.bandwidth?.() ?? 0) / 2}
              {#if day.kinds.length === 1}
                <circle {cx} {cy} {r} fill={ascentColor(day.kinds[0]!)} opacity={0.75} />
              {:else}
                {@const step = (Math.PI * 2) / day.kinds.length}
                {#each day.kinds as kind, i (i)}
                  <path
                    d={pieSlice(cx, cy, r, -Math.PI / 2 + i * step, -Math.PI / 2 + (i + 1) * step)}
                    fill={ascentColor(kind)}
                    opacity={0.75}
                  />
                {/each}
              {/if}
            {/if}
          </g>
        {/each}
      </Layer>
    {/snippet}
    </Chart>
  {/if}
</div>
<svelte:window onpointerup={commitDrag} onpointercancel={() => (dragAnchor = undefined)} />
