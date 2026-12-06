<script lang="ts">
  import { Chart, Layer, Rect } from "layerchart/svg";
  import { scaleBand } from "d3-scale";
  import type { LogbookTickDatum } from "./logbook-stats.js";
  import { calendarDays } from "./logbook-stats.js";

  let { data, selected, onclick }: { data: LogbookTickDatum[]; selected?: string; onclick: (day: string) => void } =
    $props();
  const days = $derived(calendarDays(data));
  const max = $derived(Math.max(1, ...days.map((day) => day.count)));
  const weeks = $derived([...new Set(days.map((day) => day.week))]);
  let width = $state(0);

  function opacity(count: number): number {
    return count ? 0.3 + (count / max) * 0.7 : 0.08;
  }
</script>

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
          <g
            role="button"
            tabindex={day.count > 0 ? 0 : -1}
            aria-label="Filter {day.key}: {day.count} ticks"
            aria-pressed={selected === day.key}
            onclick={() => day.count > 0 && onclick(day.key)}
            onkeydown={(event) => {
              if (day.count > 0 && (event.key === "Enter" || event.key === " ")) onclick(day.key);
            }}
            class={day.count > 0 ? "cursor-pointer outline-none" : ""}
          >
            <title>{day.key}: {day.count}</title>
            <Rect
              x={context.xScale(day.week)}
              y={context.yScale(day.weekday)}
              width={context.xScale.bandwidth?.()}
              height={context.yScale.bandwidth?.()}
              rx={2}
              fill="var(--primary)"
              opacity={selected === day.key ? 1 : opacity(day.count)}
              stroke={selected === day.key ? "var(--foreground)" : undefined}
              stroke-width={1}
            />
          </g>
        {/each}
      </Layer>
    {/snippet}
    </Chart>
  {/if}
</div>
<p class="text-[11px] text-muted-foreground">Darker squares mean more ticks.</p>
