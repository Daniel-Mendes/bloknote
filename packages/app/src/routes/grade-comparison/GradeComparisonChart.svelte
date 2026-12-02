<script lang="ts" generics="T extends ScaleId">
  import type { Scale, ScaleId } from "@bloknote/holy-grade";
  import { getGradeFromReference } from "@bloknote/holy-grade";
  import { mode } from "#lib/data/mode.svelte.js";
  import { getColorFromGrade } from "#lib/data/network/grade.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";

  let { scales }: { scales: Scale<T>[] } = $props();
  let selectedReference = $state<number>();
  let usage = $state<Record<string, number>>();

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
  const selected = $derived(rows.find((row) => row.reference === selectedReference));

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
    if (scale.id === "SAC") return "sac_scale";
    if (scale.id === "Huesler") return "via_ferrata_scale";
    return scale.osmTagName ? `climbing:grade:${scale.osmTagName}` : undefined;
  }

  function choose(reference: number) {
    selectedReference = selectedReference === reference ? undefined : reference;
  }
</script>

{#snippet gradeCell(row: (typeof rows)[number], scale: Scale<T>)}
  {@const grade = row.grades[scale.id]}
  <button
    type="button"
    class="flex min-h-9 w-full items-center justify-center gap-1.5 px-2 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
    aria-pressed={selectedReference === row.reference}
    onclick={() => choose(row.reference)}
  >
    <span
      class="size-2 shrink-0 rounded-full"
      style:background-color={getColorFromGrade(grade, scale.id, mode.current === "dark")}
    ></span>
    <span>{grade}</span>
  </button>
{/snippet}

<div class="flex min-w-0 flex-col gap-5">
  <div
    class="max-h-[70vh] max-w-full overflow-auto rounded-md border"
    aria-label="Grade comparison table"
  >
    <table class="w-full border-collapse text-sm" style:min-width={`${scales.length * 108 + 70}px`}>
      <thead class="sticky top-0 z-10 bg-muted/95 backdrop-blur">
        <tr>
          <th class="sticky left-0 z-20 border-b border-r bg-muted px-2 py-2 text-xs font-medium text-muted-foreground">
            Level
          </th>
          {#each scales as scale (scale.id)}
            <th scope="col" class="min-w-24 border-b px-2 py-2 font-semibold">
              <span>{scale.flags} {scale.name}</span>
              <span class="mt-0.5 block text-[10px] font-normal text-muted-foreground">{scale.usedIn}</span>
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.reference)}
          <tr class={selectedReference === row.reference ? "bg-primary/8" : "odd:bg-muted/20"}>
            <th scope="row" class="sticky left-0 z-[1] border-r bg-background/95 px-2 py-1 text-xs text-muted-foreground">
              {row.reference}
            </th>
            {#each scales as scale (scale.id)}
              <td class="border-b border-l">
                {@render gradeCell(row, scale)}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if selected}
    <section class="rounded-md border p-4" aria-live="polite">
      <p class="text-xs font-semibold uppercase text-muted-foreground">Equivalent grades</p>
      <p class="mt-1 text-sm text-muted-foreground">Select any grade row to compare it across these scales.</p>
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
      Click a grade to see its equivalents across all displayed scales.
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
                    : "Download all data to see"}
              </dd>
            </div>
          </dl>
        </article>
      {/each}
    </div>
  </section>
</div>
