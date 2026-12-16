<script lang="ts">
  import { Chart, Layer, Rect } from "layerchart/svg";
  import { scaleBand } from "d3-scale";
  import type { LogbookTickDatum } from "./logbook-stats.js";
  import { ascentColor, calendarDays } from "./logbook-stats.js";
  import { Button } from "#components/ui/button/index.js";
  import { hideChartTooltip, showChartTooltip } from "#components/charts/chart-tooltip-shared.svelte.js";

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

  /** The days are real squares (issue #569): the cell size follows the width, and the chart
   * height follows the cell size — one row per weekday over the shown weeks */
  const resolvedHeight = $derived((width > 0 ? (width - 6) / weeks.length : 16) * 7 + 16);

  /** Route names shown in the hover tooltip, capped to keep the tooltip readable (issue #569) */
  const TOOLTIP_NAMES = 8;

  function showDayTooltip(day: (typeof days)[number], event: PointerEvent) {
    if (day.count === 0) return hideChartTooltip();
    const names = day.names.slice(0, TOOLTIP_NAMES);
    const more = day.names.length - names.length;
    showChartTooltip(
      event.clientX,
      event.clientY,
      `${day.key} · ${day.count} ${day.count === 1 ? "log" : "logs"}`,
      names.length > 0
        ? [...names, ...(more > 0 ? [`…and ${more} more`] : [])]
        : ["No named routes"],
    );
  }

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

  /** The day hovered in the grid: its ascent-style breakdown shows above the chart (issue #506) */
  let hovered = $state<(typeof days)[number]>();

  /** Attached with an action: the plain chart wrapper is not an interactive element */
  function clearHoverOnLeave(node: HTMLElement) {
    const listener = () => (hovered = undefined);
    node.addEventListener("mouseleave", listener);
    return { destroy: () => node.removeEventListener("mouseleave", listener) };
  }

  /** Count of the hovered day's logs per ascent style, in a stable order */
  const hoveredKinds = $derived.by(() => {
    if (!hovered || hovered.kinds.length === 0) return [];
    const counts = new Map<string, number>();
    for (const kind of hovered.kinds) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    return [...counts.entries()];
  });
</script>

<div class="flex items-center justify-between gap-2">
  <!-- The hovered day's ascent-style breakdown replaces the hint while hovering (issue #506) -->
  <p class="min-h-4 text-[11px] text-muted-foreground">
    {#if hovered && hovered.count > 0}
      <span class="font-medium text-foreground">{hovered.key}</span> · {hovered.count}
      {hovered.count === 1 ? "log" : "logs"}
      {#each hoveredKinds as [kind, count] (kind)}
        <span class="ms-2 inline-flex items-center gap-1">
          <span class="size-2 rounded-xs" style:background-color={ascentColor(kind)}></span>
          {count} {kind}
        </span>
      {/each}
    {:else}
      Darker squares mean more logs. Drag to select a date range.
    {/if}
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
<div class="w-full pb-1" bind:clientWidth={width} use:clearHoverOnLeave>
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
      height={resolvedHeight}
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
            onpointerenter={(event) => {
              pointerEnter(day);
              hovered = day;
              showDayTooltip(day, event);
            }}
            onpointermove={(event) => showDayTooltip(day, event)}
            onpointerleave={hideChartTooltip}
            onkeydown={(event) => {
              if (day.count > 0 && (event.key === "Enter" || event.key === " ")) onclick(day.key);
            }}
            class={day.count > 0 ? "cursor-pointer outline-none" : "outline-none"}
          >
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
          </g>
        {/each}
      </Layer>
    {/snippet}
    </Chart>
  {/if}
</div>
<svelte:window onpointerup={commitDrag} onpointercancel={() => (dragAnchor = undefined)} />
