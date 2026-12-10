<script lang="ts" generics="T extends ScaleId">
  import { Axis, Chart, Layer, Text } from "layerchart/svg";
  import { scaleBand, scaleLinear } from "d3-scale";
  import { getGradeFromReference, getScale, type Scale, type ScaleId } from "@bloknote/holy-grade";
  import { mode } from "#lib/data/mode.svelte.js";
  import { getColorFromGrade } from "#lib/data/network/grade.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { gradingScales } from "#lib/data/grading-scales.svelte.js";

  let { scales }: { scales: Scale<T>[] } = $props();
  let selectedReference = $state<number>();
  let hoveredReference = $state<number>();
  let usage = $state<Record<string, number>>();
  let width = $state(0);

  /**
   * The scale labelling the shared difficulty axis (issue #478): difficulty references are plain
   * numbers, so a normal linear axis picks sensible tick values and each number is replaced by
   * its equivalent grade. The user's preferred scale is used when it serves the chart's grade
   * type, the first displayed scale otherwise.
   */
  const labelScale = $derived.by(() => {
    const type = scales[0]!.gradeType;
    if (type === "route" || type === "boulder" || type === "viaFerrata") {
      const preferred = getScale(gradingScales.effective(type));
      if (preferred && (preferred.gradeType === type || (preferred.alsoFor?.includes(type) ?? false))) {
        return preferred;
      }
    }
    return scales[0]!;
  });

  const references = $derived(
    [...new Set(scales.flatMap((scale) => [...scale.gradeMapping.values()]))].sort((a, b) => a - b),
  );
  const rows = $derived(
    references.map((reference) => ({
      reference,
      grades: Object.fromEntries(
        scales.map((scale) => [scale.id, getGradeFromReference(reference, scale) ?? ""]),
      ) as Record<T, string>,
    })),
  );
  /** One point per grade of every scale: x = scale, y = absolute difficulty reference (issue #366) */
  const points = $derived(
    scales.flatMap((scale) =>
      [...scale.gradeMapping].map(([grade, ref]) => ({ scaleId: scale.id, grade, ref, scale })),
    ),
  );
  const xDomain = $derived(scales.map((scale) => scale.id));
  const yDomain = $derived([references[0]! - 1, (references.at(-1) ?? 0) + 1]);
  const height = $derived(
    Math.min(1100, Math.max(380, ((references.at(-1) ?? 0) - (references[0] ?? 0)) * 10)),
  );
  const padding = { top: 12, right: 12, bottom: 44, left: 40 };
  const activeReference = $derived(hoveredReference ?? selectedReference);
  const selected = $derived(rows.find((row) => row.reference === activeReference));

  $effect(() => {
    if (!localDb.ready) return;
    let cancelled = false;
    localDb
      .getGradeUsage()
      .then((next) => {
        if (!cancelled) usage = next;
      })
      .catch((error: unknown) => console.error("Failed to count grade tags:", error));
    return () => {
      cancelled = true;
    };
  });

  function osmTag(scale: Scale<T>): string | undefined {
    if (scale.id === "Huesler") return "via_ferrata_scale";
    return scale.osmTagName ? `climbing:grade:${scale.osmTagName}` : undefined;
  }

  function choose(reference: number, event?: KeyboardEvent) {
    if (event && event.key !== "Enter" && event.key !== " ") return;
    event?.preventDefault();
    selectedReference = selectedReference === reference ? undefined : reference;
  }
</script>

<div class="flex min-w-0 flex-col gap-5">
  <div class="max-h-[70vh] min-w-0 overflow-auto rounded-md border" aria-label="Grade comparison chart">
    <div bind:clientWidth={width} style:min-width={`${scales.length * 112}px`}>
      {#if width > 0}
        <Chart
          data={points}
          x="scaleId"
          y="ref"
          {xDomain}
          {yDomain}
          xScale={scaleBand().paddingInner(0.55).paddingOuter(0.35)}
          yScale={scaleLinear()}
          {height}
          {width}
          {padding}
        >
          {#snippet children({ context })}
            <Layer
              role="img"
              aria-label="Grade comparison point cloud"
              onmouseleave={() => (hoveredReference = undefined)}
            >
              <!-- The linear difficulty axis, tick numbers replaced by equivalent grades (issue #478) -->
              <Axis
                placement="left"
                grid
                rule={false}
                format={(reference: number) => getGradeFromReference(reference, labelScale) ?? ""}
              />
              <Axis placement="bottom" format={() => ""} rule />
              <!-- Scale labels along the bottom -->
              {#each scales as scale (scale.id)}
                {@const cx = (context.xScale(scale.id) ?? 0) + (context.xScale.bandwidth?.() ?? 0) / 2}
                <text
                  x={cx}
                  y={(context.yScale(yDomain[0]) ?? 0) + 18}
                  text-anchor="middle"
                  class="fill-foreground"
                  font-size="11"
                  font-weight="600"
                >
                  {scale.flags} {scale.id}
                </text>
                <text
                  x={cx}
                  y={(context.yScale(yDomain[0]) ?? 0) + 32}
                  text-anchor="middle"
                  class="fill-muted-foreground"
                  font-size="9"
                >
                  {scale.usedIn}
                </text>
              {/each}
              <!-- Guide line + equivalent grade labels of the hovered/selected difficulty level -->
              {#if activeReference !== undefined && context.yScale(activeReference) !== undefined}
                {@const y = context.yScale(activeReference)!}
                {@const first = context.xScale(xDomain[0]) ?? 0}
                {@const last = (context.xScale(xDomain.at(-1)!) ?? 0) + (context.xScale.bandwidth?.() ?? 0)}
                <line x1={first - 6} x2={last + 6} {y} class="stroke-border" stroke-dasharray="4 3" />
                {#each points as point (`${point.scaleId}:${point.grade}`)}
                  {#if point.ref === activeReference}
                    {@const cx = (context.xScale(point.scaleId) ?? 0) + (context.xScale.bandwidth?.() ?? 0) / 2}
                    <Text
                      x={cx}
                      y={y - 10}
                      textAnchor="middle"
                      fontSize={11}
                      value={point.grade}
                      class="fill-foreground font-semibold"
                    />
                  {/if}
                {/each}
              {/if}
              {#each points as point (`${point.scaleId}:${point.grade}`)}
                {@const cx = (context.xScale(point.scaleId) ?? 0) + (context.xScale.bandwidth?.() ?? 0) / 2}
                {@const cy = context.yScale(point.ref) ?? 0}
                {@const active = activeReference === point.ref}
                {@const dimmed = activeReference !== undefined && !active}
                <g
                  role="button"
                  tabindex="0"
                  aria-label="{point.scale.name}: {point.grade}"
                  aria-pressed={selectedReference === point.ref}
                  class="cursor-pointer outline-none"
                  onclick={() => choose(point.ref)}
                  onkeydown={(event) => choose(point.ref, event)}
                  onmouseenter={() => (hoveredReference = point.ref)}
                  onfocus={() => (hoveredReference = point.ref)}
                >
                  <title>
                    {point.scale.flags} {point.scale.name}: {point.grade} · level {point.ref} · ≈{getGradeFromReference(point.ref, labelScale)}
                  </title>
                  {#if active}
                    <circle {cx} {cy} r={8} class="fill-accent/50" />
                  {/if}
                  <circle
                    {cx}
                    {cy}
                    r={active ? 4.5 : 3.5}
                    fill={getColorFromGrade(point.grade, point.scaleId, mode.current === "dark")}
                    opacity={dimmed ? 0.3 : 1}
                  />
                </g>
              {/each}
            </Layer>
          {/snippet}
        </Chart>
      {/if}
    </div>
  </div>

  {#if selected}
    <section class="rounded-md border p-4" aria-live="polite">
      <p class="text-xs font-semibold uppercase text-muted-foreground">Equivalent grades</p>
      <p class="mt-1 text-sm text-muted-foreground">Hover or select a grade to compare it across these scales.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        {#each scales as scale (scale.id)}
          <div class="flex items-center justify-between gap-3 rounded bg-muted/40 px-3 py-2">
            <span class="text-xs text-muted-foreground">{scale.name}</span>
            <span class="font-semibold">{selected.grades[scale.id]}</span>
          </div>
        {/each}
      </div>
    </section>
  {:else}
    <p class="text-xs text-muted-foreground">
      Hover or click a grade to see its equivalents across all displayed scales.
    </p>
  {/if}

  <section class="flex flex-col gap-3" aria-label="About these scales">
    <h2 class="text-lg font-semibold">About these scales</h2>
    <div class="grid gap-3 sm:grid-cols-2">
      {#each scales as scale (scale.id)}
        <article class="rounded-md border p-4">
          <h3 class="font-semibold">{scale.flags} {scale.name}</h3>
          <p class="mt-1 text-sm text-muted-foreground">{scale.description}</p>
          <dl class="mt-3 grid gap-1 text-xs">
            <div class="flex justify-between gap-3">
              <dt class="text-muted-foreground">Range</dt>
              <dd class="text-right">{[...scale.gradeMapping.keys()][0]}–{[...scale.gradeMapping.keys()].at(-1)}</dd>
            </div>
            {#if scale.usedIn}
              <div class="flex justify-between gap-3">
                <dt class="text-muted-foreground">Used in</dt>
                <dd class="text-right">{scale.usedIn}</dd>
              </div>
            {/if}
            {#if osmTag(scale)}
              <div class="flex justify-between gap-3">
                <dt class="text-muted-foreground">OSM tag</dt>
                <dd class="break-all text-right"><code>{osmTag(scale)}</code></dd>
              </div>
            {/if}
            <div class="flex justify-between gap-3">
              <dt class="text-muted-foreground">In downloaded OSM data</dt>
              <dd class="text-right">
                {usage
                  ? (usage[scale.id] ?? 0).toLocaleString()
                  : localDb.ready
                    ? "Counting…"
                    : localDb.status === "downloading"
                      ? "Downloading all data..."
                      : "Download all data to see"}
              </dd>
            </div>
          </dl>
        </article>
      {/each}
    </div>
  </section>
</div>
