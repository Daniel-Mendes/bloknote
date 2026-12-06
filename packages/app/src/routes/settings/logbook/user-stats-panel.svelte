<script lang="ts">
  import { resolve } from "$app/paths";
  import { atproto } from "#lib/data/network/atproto.svelte.js";
  import { computeUserStats, type ClimbingGradeRef, type OsmElementRef } from "@bloknote/common";
  import PendingSyncBadge from "#lib/components/pending-sync-badge.svelte";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import {
    extractRouteStyle,
    getCoordinates,
    getGrade,
    getGradeReference,
    getLength,
    STAT_STYLE_COLORS,
    STAT_STYLE_LABELS,
  } from "@bloknote/osm-climbing";
  import type { Grade } from "#lib/types.js";
  import type { OsmFeature, Tags } from "osm-api";
  import { Button } from "#components/ui/button/index.js";
  import LogbookChartCard from "./logbook-chart-card.svelte";
  import LogbookBarChart from "./logbook-bar-chart.svelte";
  import LogbookProgressionChart from "./logbook-progression-chart.svelte";
  import LogbookCalendar from "./logbook-calendar.svelte";
  import LogbookStyleBar from "./logbook-style-bar.svelte";
  import {
    ascentCounts,
    distanceStats,
    gradeHistogram,
    heatPoints,
    longestStreak,
    styleCounts,
    weekdayCounts,
    type LogbookTickDatum,
  } from "./logbook-stats.js";
  import {
    logbookFilterLabel,
    matchesLogbookFilter,
    type LogbookFilter,
  } from "./logbook-filter.js";
  import { displayLogbookGrade } from "./logbook-grade.js";

  let {
    filter,
    onfilter,
    onlength,
  }: {
    filter?: LogbookFilter;
    onfilter: (filter: LogbookFilter) => void;
    /** Clicking the climbed distance opens the ticks ordered and editable by length (issue #398) */
    onlength: () => void;
  } = $props();

  type ResolvedRef = {
    slug: string;
    name?: string;
    grade?: Grade;
    gradeRef?: number;
    style?: string;
    length?: number;
    coordinates?: { lat: number; lon: number };
  };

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
              length: getLength(tags),
              coordinates: getCoordinates(entry.data as OsmFeature),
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
    const displayed = displayLogbookGrade(grade);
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

  const sessionCount = $derived(
    new Set(
      atproto.ticks
        .map((t) => t.climbedAt)
        .filter((day): day is string => !!day)
        .map((day) => day.slice(0, 10)),
    ).size,
  );
  const routeCount = $derived(new Set(osmTicks.map((t) => refKey(t.subject!))).size);
  const tickData = $derived(
    atproto.ticks.map((tick) => {
      const resolved = tick.subject ? resolvedRefs[refKey(tick.subject)] : undefined;
      const parsedGrade = resolved?.grade ?? getGrade({ "climbing:grade": tick.grade } as Tags)?.v;
      const grade = parsedGrade ? displayLogbookGrade(parsedGrade) : undefined;
      return {
        id: tick.localId!,
        tick,
        grade,
        gradeRef: resolved?.gradeRef ?? (grade ? getGradeReference({ "climbing:grade": tick.grade } as Tags) : undefined),
        routeStyle: resolved?.style,
        length: resolved?.length,
        coordinates: resolved?.coordinates,
      } satisfies LogbookTickDatum;
    }),
  );
  /**
   * The active filter applies to the whole visualization (issue #406): the charts, the metrics
   * and the heatmap all show only the filtered logs, not just the list below.
   */
  const filteredData = $derived(
    filter
      ? tickData.filter((datum) =>
          matchesLogbookFilter(
            datum.tick,
            { grade: datum.grade, style: datum.routeStyle, coordinates: datum.coordinates },
            filter,
          ),
        )
      : tickData,
  );
  const grades = $derived(gradeHistogram(filteredData));
  const ascents = $derived(ascentCounts(filteredData));
  const weekdays = $derived(weekdayCounts(filteredData));
  const styles = $derived(styleCounts(filteredData));
  const distance = $derived(distanceStats(filteredData));
  const streak = $derived(longestStreak(filteredData));
  const mappedTicks = $derived(heatPoints(filteredData).length);

  function styleLabel(style: string): string {
    if (style === "unknown") return "Other";
    return STAT_STYLE_LABELS[style as keyof typeof STAT_STYLE_LABELS] ?? style;
  }

  /** One difficulty histogram per route style, like the sector graphs (issue #406) */
  const difficultyGroups = $derived.by(() => {
    const groups = new Map<string, LogbookTickDatum[]>();
    for (const datum of filteredData) {
      if (!datum.grade || datum.gradeRef === undefined) continue;
      const style = datum.routeStyle ?? "unknown";
      const existing = groups.get(style);
      if (existing) existing.push(datum);
      else groups.set(style, [datum]);
    }
    // Stable order: known styles in their label order first, unknown last (the "unknown" key of
    // STAT_STYLE_LABELS is skipped here so it is not pushed twice — issue #408 followup)
    const keys = Object.keys(STAT_STYLE_LABELS).filter((key) => key !== "unknown" && groups.has(key));
    if (groups.has("unknown")) keys.push("unknown");
    for (const key of groups.keys()) if (!keys.includes(key)) keys.push(key);
    return keys.map((key) => ({ style: key, data: groups.get(key)! }));
  });

  function pick(next: LogbookFilter) {
    onfilter(next);
  }

  const ascentColor = (kind: string) =>
    kind === "onsight" || kind === "flash"
      ? "var(--color-emerald-500)"
      : kind === "bailed" || kind === "hangdog"
        ? "var(--color-red-500)"
        : "var(--color-blue-500)";
</script>

{#if atproto.configured || atproto.ticks.length > 0 || atproto.stars.length > 0 || atproto.comments.length > 0 || atproto.ratings.length > 0}
  <section class="flex flex-col gap-4 border-t py-6">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="font-medium">Your climbing stats</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          {stats.totalTicks} logs ({stats.totalSends} sends, {stats.totalAttempts} attempts) · {routeCount} routes ·
          {sessionCount} sessions · {atproto.stars.length} bookmarked · {atproto.comments.length} comments ·
          {atproto.ratings.length} ratings
        </p>
      </div>
      {#if filter}
        <Button size="xs" variant="outline" onclick={() => onfilter(filter)}>
          {logbookFilterLabel(filter)}
          <span class="icon-[lucide--x] size-3" aria-hidden="true"></span>
        </Button>
      {/if}
    </div>

    {#snippet metric(label: string, value: string, detail: string, onclick?: () => void)}
      <div class="rounded-md border p-3">
        <p class="text-xs text-muted-foreground">{label}</p>
        {#if onclick}
          <button
            type="button"
            class="mt-1 text-xl font-semibold underline-offset-2 hover:underline"
            title="Show the climbs by length"
            {onclick}
          >
            {value}
          </button>
        {:else}
          <p class="mt-1 text-xl font-semibold">{value}</p>
        {/if}
        <p class="text-[11px] text-muted-foreground">{detail}</p>
      </div>
    {/snippet}

    <div class="grid gap-3 sm:grid-cols-3">
      {@render metric("Distance climbed", `${(distance.meters / 1000).toFixed(distance.meters >= 10_000 ? 0 : 1)} km`, `${distance.missingRoutes} routes without a length`, onlength)}
      {@render metric("Longest streak", `${streak} days`, "Consecutive climbing days")}
      {@render metric("Mapped sends", String(mappedTicks), "Unique climbed locations")}
    </div>

    <div class="grid min-w-0 gap-3 lg:grid-cols-2">
      {#each difficultyGroups as group (group.style)}
        <LogbookChartCard title="{styleLabel(group.style)} difficulty">
          <LogbookBarChart
            data={gradeHistogram(group.data)}
            label="Log count by grade"
            color={() => STAT_STYLE_COLORS[group.style as keyof typeof STAT_STYLE_COLORS] ?? "var(--primary)"}
            selected={filter?.kind === "grade" && (filter.style ?? "unknown") === group.style
              ? filter.value
              : undefined}
            onclick={(datum) => pick({ kind: "grade", value: datum.key, style: group.style })}
          />
        </LogbookChartCard>
      {/each}
      {#if grades.length > 0}
        <LogbookChartCard title="Maximum grade over time">
          <LogbookProgressionChart data={filteredData} {filter} onclick={(point) =>
            pick({ kind: "period", value: point.period, style: point.style })} />
        </LogbookChartCard>
      {/if}

      <LogbookChartCard title="Sends by weekday">
        <LogbookBarChart
          data={weekdays}
          label="Logs by weekday"
          selected={filter?.kind === "weekday" ? filter.value : undefined}
          onclick={(datum) => pick({ kind: "weekday", value: datum.key })}
        />
      </LogbookChartCard>
      <LogbookChartCard title="Log types">
        <LogbookBarChart
          data={ascents}
          label="Logs by ascent style"
          selected={filter?.kind === "ascent" ? filter.value : undefined}
          color={(datum) => ascentColor(datum.key)}
          onclick={(datum) => pick({ kind: "ascent", value: datum.key })}
        />
      </LogbookChartCard>

      <div class="lg:col-span-2">
        <LogbookChartCard title="Activity">
          <LogbookCalendar
            data={filteredData}
            selected={filter?.kind === "day" ? filter.value : undefined}
            selectedRange={filter?.kind === "range" ? filter.value : undefined}
            onclick={(day) => pick({ kind: "day", value: day })}
            onrange={(start, end) => pick({ kind: "range", value: `${start}/${end}` })}
          />
        </LogbookChartCard>
      </div>

      <div class="lg:col-span-2">
        <LogbookChartCard title="Climber type">
          <LogbookStyleBar
            data={styles}
            selected={filter?.kind === "style" ? filter.value : undefined}
            onclick={(datum) => pick({ kind: "style", value: datum.key })}
          />
        </LogbookChartCard>
      </div>

      {#if mappedTicks > 0}
        <div class="lg:col-span-2">
          <LogbookChartCard title="Climbing heatmap">
            {#await import("#lib/components/geo-heatmap.svelte")}
              <div class="h-72 rounded-md bg-muted/40"></div>
            {:then { default: GeoHeatmap }}
              <GeoHeatmap
                points={heatPoints(filteredData)}
                area={filter?.kind === "area" ? filter.value : undefined}
                label="Map heatmap of climbing logs"
                onselect={(bbox) => {
                  // Shift+drag lasso (issue #406): select the logs inside the rectangle;
                  // a shift+click clears the selection
                  if (bbox) pick({ kind: "area", value: `${bbox.minLon},${bbox.minLat},${bbox.maxLon},${bbox.maxLat}` });
                  else if (filter?.kind === "area") pick(filter);
                }}
              />
            {/await}
          </LogbookChartCard>
        </div>
      {/if}
    </div>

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
