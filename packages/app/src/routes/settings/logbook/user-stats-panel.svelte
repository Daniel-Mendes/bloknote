<script lang="ts">
  import { resolve } from "$app/paths";
  import { atproto } from "#lib/data/network/atproto.svelte.js";
  import { computeUserStats, type ClimbingGradeRef, type OsmElementRef } from "@bloknote/common";
  import type { OsmFeature } from "osm-api";
  import PendingSyncBadge from "#lib/components/pending-sync-badge.svelte";
  import { Chart, Layer, Axis, Rect, Text } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { getGrade, getGradeReference } from "@bloknote/osm-climbing";
  import { extractRouteStyle } from "@bloknote/osm-climbing";
  import { Button } from "#components/ui/button/index.js";
  import { getReference, getScale, type ScaleId } from "@bloknote/holy-grade";
  import type { Grade } from "#lib/types.js";
  import {
    bandRefs,
    clearTickFilter,
    describeTickFilter,
    displayGrade,
    gradeBand,
    tickFilter,
    type TickFilter,
  } from "./tick-filter.svelte.js";

  type ResolvedRef = { slug: string; name?: string; grade?: Grade; gradeRef?: number; style?: string };

  /** Applies a graph click to the shared tick filter (issue #277) */
  function filterTicks(filter: TickFilter) {
    tickFilter.value = filter;
  }

  /** Clicking a pyramid bar filters the ticks of the whole grade band (e.g. all of 5.12) */
  function filterPyramidGrade(entries: typeof pyramidEntries, grade: string) {
    const gradeType = getScale(entries[0]!.scale as ScaleId)?.gradeType;
    filterTicks({ gradeType, ...bandRefs(entries, grade), gradeLabel: gradeBand(grade) });
  }

  /** Clicking a tries-per-grade bar filters the band within the scale's grade type (issue #277) */
  function filterTryGrade(group: (typeof triesPerScale)[number], grade: string) {
    const gradeType = getScale(group.scaleId as ScaleId)?.gradeType;
    filterTicks({ gradeType, ...bandRefs(group.entries, grade), gradeLabel: gradeBand(grade) });
  }

  /** Ticks and stars resolved against the local database: the route's slug, name, and grade */
  let resolvedRefs = $state<Record<string, ResolvedRef>>({});

  /** Ticks pointing at an OSM element: subject-less ticks (routes not on OSM yet) are excluded */
  const osmTicks = $derived(atproto.ticks.filter((t) => t.subject));

  const osmRefs = $derived([
    ...new Set([...osmTicks, ...atproto.stars].map((entry) => `${entry.subject!.type}-${entry.subject!.id}`)),
  ]);

  $effect(() => {
    const refs = osmRefs;
    if (!localDb.ready || refs.length === 0) return;
    void localDb.getByOsmRefs(refs).then((entries) => {
      resolvedRefs = Object.fromEntries(
        Object.entries(entries).map(([ref, entry]) => {
          const tags = "tags" in entry.data ? (entry.data.tags ?? {}) : {};
          return [
            ref,
            {
              slug: entry.slug,
              name: tags.name,
              grade: getGrade(tags)?.v,
              gradeRef: getGradeReference(tags),
              style: extractRouteStyle(tags),
            },
          ];
        }),
      );
    });
  });

  const refKey = (subject: OsmElementRef) => `${subject.type}-${subject.id}`;

  /** Grade of a tick's route in the display scale, resolved against the local database */
  function gradeLookup(subject: OsmElementRef): ClimbingGradeRef | undefined {
    const grade = resolvedRefs[refKey(subject)]?.grade;
    if (!grade || grade.scale === "unknown") return undefined;
    const displayed = displayGrade(grade);
    if (displayed.scale === "unknown") return undefined;
    return { scale: displayed.scale, value: displayed.v };
  }

  const stats = $derived(computeUserStats(atproto.ticks, gradeLookup));

  function refHref(type: string, id: number): string {
    const resolved = resolvedRefs[`${type}-${id}`];
    return resolved
      ? resolve("/world/[...slug]", { slug: resolved.slug })
      : `${resolve("/world/[...slug]", { slug: "" })}?id=${type}-${id}`;
  }

  const styleBars = $derived([
    { label: "Onsight", count: stats.byStyle.onsight ?? 0, color: "#10b981" },
    { label: "Flash", count: stats.byStyle.flash ?? 0, color: "#06b6d4" },
    { label: "Redpoint", count: stats.byStyle.redpoint ?? 0, color: "#3b82f6" },
    { label: "Pinkpoint", count: stats.byStyle.pinkpoint ?? 0, color: "#6366f1" },
    { label: "Hangdog", count: stats.byStyle.hangdog ?? 0, color: "#f59e0b" },
    { label: "Bailed", count: stats.byStyle.bailed ?? 0, color: "#ef4444" },
  ]);

  const maxStyleCount = $derived(Math.max(1, ...styleBars.map((b) => b.count)));
  const padding = { top: 14, right: 10, bottom: 24, left: 28 };

  /** Distinct climbing days grouped per month */
  const sessionMonths = $derived.by(() => {
    const months = new Map<string, Set<string>>();
    for (const tick of atproto.ticks) {
      if (!tick.climbedAt) continue;
      const day = tick.climbedAt.slice(0, 10);
      const days = months.get(day.slice(0, 7)) ?? months.set(day.slice(0, 7), new Set()).get(day.slice(0, 7))!;
      days.add(day);
    }
    return fillMonthGaps(
      [...months.entries()]
        .map(([month, days]) => ({ month, sessions: days.size }))
        .sort((a, b) => a.month.localeCompare(b.month)),
      (month) => ({ month, sessions: 0 }),
    );
  });

  /** All months between the first and last entry, so months without ticks show as zeros on a
   * continuous timeline instead of vanishing (issue #277) */
  function fillMonthGaps<T extends { month: string }>(entries: T[], make: (month: string) => T): T[] {
    if (entries.length === 0) return [];
    const known = new Map(entries.map((entry) => [entry.month, entry]));
    const out: T[] = [];
    const parse = (month: string) => month.split("-").map(Number) as [number, number];
    let [year, month] = parse(entries[0]!.month);
    const [lastYear, lastMonth] = parse(entries.at(-1)!.month);
    while (year < lastYear || (year === lastYear && month <= lastMonth)) {
      const key = `${year}-${String(month).padStart(2, "0")}`;
      out.push(known.get(key) ?? make(key));
      month++;
      if (month > 12) {
        month = 1;
        year++;
      }
    }
    return out;
  }

  const sessionCount = $derived(sessionMonths.reduce((total, m) => total + m.sessions, 0));
  const routeCount = $derived(new Set(osmTicks.map((t) => refKey(t.subject!))).size);
  const maxSessions = $derived(Math.max(1, ...sessionMonths.map((m) => m.sessions)));

  /** Best clean send grade for each month, as a reference number for comparison */
  const maxGradePerMonth = $derived.by(() => {
    const months = new Map<string, { ref: number; grade?: Grade }>();
    for (const tick of atproto.ticks) {
      if (tick.outcome === "attempt" || !tick.climbedAt || !tick.subject) continue;
      const info = resolvedRefs[refKey(tick.subject)];
      if (info?.gradeRef === undefined || !info.grade || info.grade.scale === "unknown") continue;
      const month = tick.climbedAt.slice(0, 7);
      const current = months.get(month);
      if (!current || info.gradeRef > current.ref)
        months.set(month, { ref: info.gradeRef, grade: displayGrade(info.grade) });
    }
    return fillMonthGaps(
      [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, entry]) => ({ month, ...entry })),
      (month) => ({ month, ref: 0, grade: undefined }),
    );
  });
  const maxGradeRef = $derived(Math.max(1, ...maxGradePerMonth.map((m) => m.ref)));

  /**
   * Tries (attempts) per grade, grouped per grading system: boulder, route, ice… each get their
   * own graph instead of mixing scales on one axis (issue #277)
   */
  const triesPerScale = $derived.by(() => {
    const groups = new Map<string, { grade: string; count: number; ref: number }[]>();
    for (const tick of osmTicks) {
      if (tick.outcome !== "attempt") continue;
      const info = resolvedRefs[refKey(tick.subject!)];
      if (!info?.grade || info.grade.scale === "unknown") continue;
      const displayed = displayGrade(info.grade);
      if (displayed.scale === "unknown") continue;
      const ref = getReference(displayed.v, getScale(displayed.scale as ScaleId)!) ?? 0;
      const list = groups.get(displayed.scale) ?? [];
      const entry = list.find((e) => e.grade === displayed.v) ?? { grade: displayed.v, count: 0, ref };
      entry.count += 1;
      if (!list.includes(entry)) list.push(entry);
      groups.set(displayed.scale, list);
    }
    return [...groups.entries()].map(([scaleId, entries]) => ({
      scaleId,
      label: getScale(scaleId as ScaleId)?.name ?? scaleId,
      entries: entries.sort((a, b) => a.ref - b.ref),
      max: Math.max(1, ...entries.map((e) => e.count)),
    }));
  });

  /** Grade pyramid, filterable by route style */
  let pyramidType = $state("all");
  const pyramidTypes = $derived([
    "all",
    ...new Set(
      osmTicks.map((t) => resolvedRefs[refKey(t.subject!)]?.style).filter((style): style is string => !!style),
    ),
  ]);
  const pyramidStats = $derived(
    computeUserStats(
      pyramidType === "all"
        ? atproto.ticks
        : osmTicks.filter((t) => resolvedRefs[refKey(t.subject!)]?.style === pyramidType),
      gradeLookup,
    ),
  );
  const pyramidEntries = $derived(
    [...pyramidStats.pyramid]
      .map((entry) => ({ ...entry, ref: getReference(entry.grade, getScale(entry.scale as ScaleId)!) ?? 0 }))
      .sort((a, b) => a.ref - b.ref),
  );
  const maxPyramidCount = $derived(Math.max(1, ...pyramidEntries.map((e) => e.total)));
  const pyramidHeight = $derived(pyramidEntries.length * 26 + padding.top + padding.bottom);

  /** The pyramid split per grading system: boulder, route, ice… each on their own graph (issue #277) */
  const pyramidGroups = $derived.by(() => {
    const groups = new Map<string, typeof pyramidEntries>();
    for (const entry of pyramidEntries) {
      const gradeType = getScale(entry.scale as ScaleId)?.gradeType ?? "route";
      const list = groups.get(gradeType) ?? [];
      list.push(entry);
      groups.set(gradeType, list);
    }
    return [...groups.entries()].map(([gradeType, entries]) => ({
      gradeType,
      entries,
      max: Math.max(1, ...entries.map((e) => e.total)),
      height: entries.length * 26 + padding.top + padding.bottom,
    }));
  });

  const monthLabel = (month: string) =>
    new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "2-digit" });

  // -------------------------------------------------------------------------------------------
  // GitHub-style heat map of the ticks per day (issue #300)
  // -------------------------------------------------------------------------------------------

  const toDayKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const CELL_SIZE = 11;
  const CELL_GAP = 2;

  /** Ticks per day, keyed "YYYY-MM-DD" */
  const ticksPerDay = $derived.by(() => {
    const days = new Map<string, number>();
    for (const tick of atproto.ticks) {
      if (!tick.climbedAt) continue;
      const day = tick.climbedAt.slice(0, 10);
      days.set(day, (days.get(day) ?? 0) + 1);
    }
    return days;
  });

  /** Width of the heat map: the number of weeks adapts to it instead of scrolling (issue #299) */
  let heatmapWidth = $state(0);

  const heatmapWeeks = $derived.by(() => {
    if (ticksPerDay.size === 0) return [];
    const weeks = Math.max(
      8,
      Math.min(53, Math.floor((heatmapWidth - CELL_SIZE) / (CELL_SIZE + CELL_GAP))),
    );
    const today = new Date();
    const todayKey = toDayKey(today);
    // Align the first column to a Monday, ending with the current week
    const start = new Date(today);
    start.setDate(start.getDate() - (weeks - 1) * 7);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));

    const result: { key: string; label?: string; days: { day: string; count: number; future: boolean }[] }[] = [];
    let lastMonth = "";
    for (let w = 0; w < weeks; w++) {
      const days: { day: string; count: number; future: boolean }[] = [];
      let firstMonth = "";
      for (let d = 0; d < 7; d++) {
        const date = new Date(start);
        date.setDate(start.getDate() + w * 7 + d);
        const key = toDayKey(date);
        if (d === 0) firstMonth = key.slice(0, 7);
        days.push({ day: key, count: ticksPerDay.get(key) ?? 0, future: key > todayKey });
      }
      // Label the column when its first day enters a new month
      const label = firstMonth !== lastMonth ? monthShortLabel(firstMonth) : undefined;
      if (label) lastMonth = firstMonth;
      result.push({ key: days[0]!.day, label, days });
    }
    return result;
  });

  const monthShortLabel = (month: string) =>
    new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" });

  const heatClass = (count: number) => {
    if (count === 0) return "bg-muted";
    if (count === 1) return "bg-emerald-200 dark:bg-emerald-800";
    if (count === 2) return "bg-emerald-400 dark:bg-emerald-700";
    if (count === 3) return "bg-emerald-500 dark:bg-emerald-600";
    return "bg-emerald-600 dark:bg-emerald-500";
  };

  const heatTitle = (day: string, count: number) =>
    `${count} tick${count === 1 ? "" : "s"} on ${new Date(`${day}T00:00:00`).toLocaleDateString()}`;
</script>

<!-- Vertical bars shared by the per-grade charts (issue #277); clicking a bar filters the tick list -->
{#snippet gradeBars(
  entries: { grade: string; count: number; ref?: number }[],
  max: number,
  color: string,
  onGradeClick?: (grade: string) => void,
)}
  <div class="h-[160px] w-full max-w-md">
    <Chart
      data={entries}
      height={160}
      x="grade"
      y="count"
      xScale={scaleBand().padding(0.28)}
      yScale={scaleLinear()}
      yDomain={[0, max]}
      {padding}
    >
      {#snippet children({ context })}
        <Layer>
          <Axis placement="left" ticks={Math.min(4, max)} grid rule />
          <Axis placement="bottom" rule />
          {#each entries as entry (entry.grade)}
            {@const x = context.xScale(entry.grade) ?? 0}
            {@const bw = context.xScale.bandwidth?.() ?? 20}
            {@const yTop = context.yScale(entry.count)}
            {@const yBot = context.yScale(0)}
            <g
              role="button"
              tabindex={onGradeClick ? 0 : undefined}
              onclick={() => onGradeClick?.(entry.grade)}
              onkeydown={(e) => onGradeClick && e.key === "Enter" && onGradeClick(entry.grade)}
              style={onGradeClick ? "cursor:pointer" : undefined}
            >
              <Rect {x} y={yTop} width={bw} height={Math.max(1, yBot - yTop)} fill={color} rx={2} />
              <Text
                x={x + bw / 2}
                y={yTop - 4}
                textAnchor="middle"
                fontSize={10}
                value={String(entry.count)}
                class="fill-muted-foreground"
              />
            </g>
          {/each}
        </Layer>
      {/snippet}
    </Chart>
  </div>
{/snippet}

<!-- Horizontal pyramid bars shared by the per-grading-system pyramids (issue #277); clicking a
	bar filters the tick list -->
{#snippet pyramidChart(entries: typeof pyramidEntries, max: number, height: number)}
  <div class="w-full max-w-md" style={`height: ${height}px`}>
    <Chart
      data={entries}
      height={height}
      x="total"
      y="grade"
      xScale={scaleLinear()}
      yScale={scaleBand().padding(0.2)}
      xDomain={[0, max]}
      {padding}
    >
      {#snippet children({ context })}
        <Layer>
          <Axis placement="bottom" ticks={Math.min(4, max)} grid rule />
          {#each entries as entry (entry.grade)}
            {@const y = context.yScale(entry.grade) ?? 0}
            {@const bh = context.yScale.bandwidth?.() ?? 16}
            {@const wTotal = context.xScale(entry.total) - context.xScale(0)}
            {@const wSends = context.xScale(entry.sends) - context.xScale(0)}
            <g
              role="button"
              tabindex="0"
              onclick={() => filterPyramidGrade(entries, entry.grade)}
              onkeydown={(e) => e.key === "Enter" && filterPyramidGrade(entries, entry.grade)}
              style="cursor:pointer"
            >
              <Rect
                x={context.xScale(0)}
                {y}
                width={Math.max(1, wTotal)}
                height={bh}
                fill="#f59e0b"
                rx={2}
                opacity={0.45}
              />
              <Rect x={context.xScale(0)} {y} width={Math.max(1, wSends)} height={bh} fill="#10b981" rx={2} />
              <Text x={4} y={y + bh / 2} fontSize={10} dominantBaseline="middle" value={entry.grade} />
            </g>
          {/each}
        </Layer>
      {/snippet}
    </Chart>
    <p class="mt-1 text-xs text-muted-foreground">
      <span class="inline-block size-2 rounded-sm bg-[#10b981] align-middle"></span> sends ·
      <span class="inline-block size-2 rounded-sm bg-[#f59e0b]/45 align-middle"></span> attempts
    </p>
  </div>
{/snippet}

{#if atproto.configured || atproto.ticks.length > 0 || atproto.stars.length > 0 || atproto.comments.length > 0 || atproto.ratings.length > 0}
  <section class="flex flex-col gap-4 border-t py-6">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="font-medium">Your climbing stats</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          {stats.totalTicks} ticks ({stats.totalSends} sends, {stats.totalAttempts} attempts) · {routeCount} routes ·
          {sessionCount} sessions · {atproto.stars.length} bookmarked · {atproto.comments.length} comments ·
          {atproto.ratings.length} ratings
        </p>
      </div>
      <!-- The active tick filter from the graph clicks, dismissible (issue #277) -->
      {#if tickFilter.value}
        <span class="flex items-center gap-1 rounded-full border bg-muted px-2.5 py-1 text-xs">
          {describeTickFilter(tickFilter.value).join(" · ")}
          <button
            type="button"
            aria-label="Clear tick filters"
            title="Clear filters"
            class="rounded-full p-0.5 hover:bg-background"
            onclick={clearTickFilter}
          >
            <span aria-hidden="true" class="icon-[lucide--x] size-3.5"></span>
          </button>
        </span>
      {/if}
    </div>

    {#if stats.totalTicks > 0}
      <div class="h-[160px] w-full max-w-md">
        <Chart
          data={styleBars}
          height={160}
          x="label"
          y="count"
          xScale={scaleBand().padding(0.28)}
          yScale={scaleLinear()}
          yDomain={[0, maxStyleCount]}
          {padding}
        >
          {#snippet children({ context })}
            <Layer>
              <Axis placement="left" ticks={Math.min(4, maxStyleCount)} grid rule />
              <Axis placement="bottom" rule />
              {#each styleBars as bar (bar.label)}
                {@const x = context.xScale(bar.label) ?? 0}
                {@const bw = context.xScale.bandwidth?.() ?? 20}
                {@const yTop = context.yScale(bar.count)}
                {@const yBot = context.yScale(0)}
                <g
                  role="button"
                  tabindex="0"
                  onclick={() => filterTicks({ ascentStyle: bar.label.toLowerCase() })}
                  onkeydown={(e) => e.key === "Enter" && filterTicks({ ascentStyle: bar.label.toLowerCase() })}
                  style="cursor:pointer"
                >
                  <Rect {x} y={yTop} width={bw} height={Math.max(1, yBot - yTop)} fill={bar.color} rx={2} />
                  <Text
                    x={x + bw / 2}
                    y={yTop - 4}
                    textAnchor="middle"
                    fontSize={10}
                    value={String(bar.count)}
                    class="fill-muted-foreground"
                  />
                </g>
              {/each}
            </Layer>
          {/snippet}
        </Chart>
      </div>
    {/if}

    {#if pyramidEntries.length > 0}
      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <h3 class="text-xs font-semibold uppercase text-muted-foreground">Grade pyramid</h3>
          <div class="flex flex-wrap gap-1">
            {#each pyramidTypes as type (type)}
              <Button
                size="xs"
                variant={pyramidType === type ? "secondary" : "ghost"}
                class="h-6 capitalize"
                onclick={() => (pyramidType = type)}
              >
                {type}
              </Button>
            {/each}
          </div>
        </div>
        <!-- One pyramid per grading system: boulder, route, ice… are not mixed on one axis (issue #277) -->
        {#each pyramidGroups as group (group.gradeType)}
          <div class="flex flex-col gap-2">
            <!-- Clicking the grade-system label filters the tick list for that grade type (issue #277) -->
            <button
              type="button"
              class="w-fit text-xs font-semibold capitalize text-muted-foreground hover:underline"
              onclick={() => filterTicks({ gradeType: group.gradeType })}
            >
              {group.gradeType}
            </button>
            {@render pyramidChart(group.entries, group.max, group.height)}
          </div>
        {/each}
      </div>
    {/if}

    {#if maxGradePerMonth.length > 1}
      <div class="flex flex-col gap-2">
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Max grade climbed per month</h3>
        <div class="h-[160px] w-full max-w-md">
          <Chart
            data={maxGradePerMonth}
            height={160}
            x="month"
            y="ref"
            xScale={scaleBand().padding(0.28)}
            yScale={scaleLinear()}
            yDomain={[0, maxGradeRef]}
            {padding}
          >
            {#snippet children({ context })}
              <Layer>
                <Axis placement="left" ticks={Math.min(4, maxGradeRef)} grid rule />
                <Axis placement="bottom" rule format={(v: string) => monthLabel(v)} />
                {#each maxGradePerMonth as entry (entry.month)}
                  {@const x = context.xScale(entry.month) ?? 0}
                  {@const bw = context.xScale.bandwidth?.() ?? 20}
                  {@const yTop = context.yScale(entry.ref)}
                  {@const yBot = context.yScale(0)}
                  <g
                    role="button"
                    tabindex="0"
                    onclick={() => filterTicks({ month: entry.month })}
                    onkeydown={(e) => e.key === "Enter" && filterTicks({ month: entry.month })}
                    style="cursor:pointer"
                  >
                    <Rect {x} y={yTop} width={bw} height={Math.max(1, yBot - yTop)} fill="#3b82f6" rx={2} />
                    {#if entry.grade}
                      <Text
                        x={x + bw / 2}
                        y={yTop - 4}
                        textAnchor="middle"
                        fontSize={10}
                        value={entry.grade.v}
                        class="fill-muted-foreground"
                      />
                    {/if}
                  </g>
                {/each}
              </Layer>
            {/snippet}
          </Chart>
        </div>
      </div>
    {/if}

    {#if sessionMonths.length > 1}
      <div class="flex flex-col gap-2">
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Climbing sessions per month</h3>
        <div class="h-[160px] w-full max-w-md">
          <Chart
            data={sessionMonths}
            height={160}
            x="month"
            y="sessions"
            xScale={scaleBand().padding(0.28)}
            yScale={scaleLinear()}
            yDomain={[0, maxSessions]}
            {padding}
          >
            {#snippet children({ context })}
              <Layer>
                <Axis placement="left" ticks={Math.min(4, maxSessions)} grid rule />
                <Axis placement="bottom" rule format={(v: string) => monthLabel(v)} />
                {#each sessionMonths as entry (entry.month)}
                  {@const x = context.xScale(entry.month) ?? 0}
                  {@const bw = context.xScale.bandwidth?.() ?? 20}
                  {@const yTop = context.yScale(entry.sessions)}
                  {@const yBot = context.yScale(0)}
                  <g
                    role="button"
                    tabindex="0"
                    onclick={() => filterTicks({ month: entry.month })}
                    onkeydown={(e) => e.key === "Enter" && filterTicks({ month: entry.month })}
                    style="cursor:pointer"
                  >
                    <Rect {x} y={yTop} width={bw} height={Math.max(1, yBot - yTop)} fill="#10b981" rx={2} />
                    <Text
                      x={x + bw / 2}
                      y={yTop - 4}
                      textAnchor="middle"
                      fontSize={10}
                      value={String(entry.sessions)}
                      class="fill-muted-foreground"
                    />
                  </g>
                {/each}
              </Layer>
            {/snippet}
          </Chart>
        </div>
      </div>
    {/if}

    {#if heatmapWeeks.length > 0}
      <div class="flex flex-col gap-2">
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Tick heat map</h3>
        <!-- Week count adapts to the available width instead of scrolling (issue #299) -->
        <div class="w-full" bind:clientWidth={heatmapWidth}>
          <div class="flex flex-col gap-0.5">
            <!-- Month labels, aligned with the week columns -->
            <div class="flex" style:gap="{CELL_GAP}px">
              {#each heatmapWeeks as week (week.key)}
                <span class="w-[11px] shrink-0 overflow-visible whitespace-nowrap text-[9px] leading-none">
                  {week.label ?? ""}
                </span>
              {/each}
            </div>
            <div class="flex" style:gap="{CELL_GAP}px">
              {#each heatmapWeeks as week (week.key)}
                <div class="flex flex-col" style:gap="{CELL_GAP}px">
                  {#each week.days as cell (cell.day)}
                    {#if cell.future}
                      <span class="size-[11px] rounded-xs" aria-hidden="true"></span>
                    {:else if cell.count > 0}
                      <button
                        type="button"
                        class="size-[11px] cursor-pointer rounded-xs {heatClass(cell.count)}"
                        title={heatTitle(cell.day, cell.count)}
                        aria-label={heatTitle(cell.day, cell.count)}
                        onclick={() => filterTicks({ day: cell.day })}
                      ></button>
                    {:else}
                      <span class="size-[11px] rounded-xs {heatClass(cell.count)}" title={heatTitle(cell.day, 0)}>
                      </span>
                    {/if}
                  {/each}
                </div>
              {/each}
            </div>
          </div>
          <p class="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            Less
            {#each [0, 1, 2, 3, 4] as level (level)}
              <span class="size-[11px] rounded-xs {heatClass(level)}"></span>
            {/each}
            More · click a day to filter the tick list
          </p>
        </div>
      </div>
    {/if}

    {#if stats.totalAttempts > 0 && triesPerScale.length > 0}
      {#each triesPerScale as group (group.scaleId)}
        <div class="flex flex-col gap-2">
          <!-- Clicking the grading-system label filters the tick list for its grade type (issue #277) -->
          <button
            type="button"
            class="w-fit text-xs font-semibold uppercase text-muted-foreground hover:underline"
            onclick={() => filterTicks({ gradeType: getScale(group.scaleId as ScaleId)?.gradeType })}
          >
            Tries per grade · {group.label}
          </button>
          {@render gradeBars(group.entries, group.max, "#8b5cf6", (grade) => filterTryGrade(group, grade))}
        </div>
      {/each}
    {/if}

    {#if atproto.stars.length > 0}
      <div>
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Bookmarked climbs</h3>
        <ul class="mt-1.5 flex flex-wrap gap-2 text-sm">
          {#each atproto.stars as star (star)}
            <li>
              <a
                href={refHref(star.subject.type, star.subject.id)}
                class="inline-flex rounded border px-2 py-0.5 text-xs hover:bg-muted"
              >
                {resolvedRefs[`${star.subject.type}-${star.subject.id}`]?.name ??
                  star.label ??
                  `${star.subject.type}/${star.subject.id}`}
              </a>
              {#if !star.uri}
                <PendingSyncBadge />
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </section>
{/if}
