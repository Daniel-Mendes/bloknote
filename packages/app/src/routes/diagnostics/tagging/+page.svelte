<script lang="ts">
  import { Button } from "#components/ui/button/index.js";
  import GeoHeatmap from "#lib/components/geo-heatmap.svelte";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { pageTitle } from "#lib/page-title.js";
  import type { GlobalDiagnosticStat, GlobalDiagnosticsResult } from "#lib/data/parse/diagnostics.js";


  pageTitle("Bloknote - Tagging diagnostics");

  let result = $state<GlobalDiagnosticsResult>();
  let scanning = $state(false);
  let scanError = $state("");
  let selected = $state<GlobalDiagnosticStat>();

  async function scan() {
    if (!localDb.ready || scanning) return;
    scanning = true;
    scanError = "";
    selected = undefined;
    try {
      result = await localDb.getAllDiagnostics();
    } catch (error) {
      scanError = error instanceof Error ? error.message : String(error);
    } finally {
      scanning = false;
    }
  }

  $effect(() => {
    if (localDb.ready && !result && !scanning && !scanError) void scan();
  });

  const total = $derived(result?.diagnostics.reduce((sum, d) => sum + d.count, 0) ?? 0);
</script>

<svelte:head><title>{pageTitle("Bloknote - Tagging diagnostics")}</title></svelte:head>

<main class="mx-auto w-full max-w-3xl px-4 py-8">
  <h1 class="text-2xl font-semibold">Tagging diagnostics</h1>
  <p class="mt-2 text-sm text-muted-foreground">
    Every tagging diagnostic the app runs, scanned over the whole downloaded dataset. The scan reads
    the static data, so pending local edits are not included. The per-place diagnostics of an area
    are in its Diagnostics tab.
  </p>

  {#if !localDb.ready}
    <div class="mt-6 flex flex-col gap-3 rounded-md border p-4 text-sm">
      <span class="text-muted-foreground">
        {localDb.status === "downloading"
          ? "Preparing all data..."
          : "Scanning the whole world needs all the data on this device."}
      </span>
      {#if localDb.status !== "downloading"}
        <Button size="sm" variant="outline" onclick={() => localDb.download()} class="self-start">
          Download all data
        </Button>
      {/if}
    </div>
  {:else if scanError}
    <div class="mt-6 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
      The scan failed: {scanError}
      <Button size="sm" variant="outline" onclick={() => void scan()} class="ms-3">Retry</Button>
    </div>
  {:else if scanning || !result}
    <p class="mt-6 text-sm text-muted-foreground">
      <span aria-hidden="true" class="icon-[lucide--loader-circle] me-1 inline size-3.5 animate-spin"></span>
      Scanning the whole world…
    </p>
  {:else}
    <div class="mt-6 flex flex-wrap items-center gap-3 text-sm">
      <span class="text-muted-foreground">
        {result.scanned.toLocaleString()} elements scanned,
        {result.diagnostics.length} diagnostic{result.diagnostics.length === 1 ? "" : "s"},
        {total.toLocaleString()} failure{total === 1 ? "" : "s"}.
      </span>
      <Button size="sm" variant="outline" onclick={() => void scan()} disabled={scanning}>Scan again</Button>
    </div>

    {#if result.diagnostics.length === 0}
      <div class="mt-6 flex items-center gap-2 rounded-md border p-4 text-sm text-muted-foreground">
        <span aria-hidden="true" class="icon-[lucide--check-circle-2] shrink-0 size-4 text-emerald-600"></span>
        <span>Nothing failed anywhere in the world.</span>
      </div>
    {:else}
      <ul class="mt-6 flex flex-col gap-1.5">
        {#each result.diagnostics as diagnostic (diagnostic.id)}
          <li>
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm transition hover:bg-accent/50 {selected?.id === diagnostic.id ? 'border-primary bg-accent/50' : ''}"
              onclick={() => (selected = selected?.id === diagnostic.id ? undefined : diagnostic)}
            >
              {#if diagnostic.severity === "error"}
                <span
                  aria-hidden="true"
                  class="icon-[lucide--circle-alert] shrink-0 size-4 text-destructive"
                ></span>
              {:else}
                <span
                  aria-hidden="true"
                  class="icon-[lucide--triangle-alert] shrink-0 size-4 text-amber-600 dark:text-amber-400"
                ></span>
              {/if}
              <span class="grow">{diagnostic.title}</span>
              <span class="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
                {diagnostic.count.toLocaleString()}
              </span>
            </button>
          </li>
        {/each}
      </ul>

      {#if selected}
        <section class="mt-6 flex flex-col gap-2" aria-label="Where {selected.title} happens">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold">{selected.title}</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">{selected.description}</p>
            </div>
            <Button size="xs" variant="ghost" onclick={() => (selected = undefined)} aria-label="Close map">
              <span class="icon-[lucide--x] shrink-0 size-4"></span>
            </Button>
          </div>
          <GeoHeatmap points={selected.points} label="Heatmap of {selected.title}" />
          <p class="text-xs text-muted-foreground">
            Failures are aggregated on a 0.5° grid: brighter means more failing elements.
          </p>
        </section>
      {/if}
    {/if}
  {/if}
</main>
