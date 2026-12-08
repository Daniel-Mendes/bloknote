<script lang="ts">
  import { onMount } from "svelte";
  import * as Sidebar from "#components/ui/sidebar/index.js";
  import { Button } from "#components/ui/button/index.js";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { settings } from "#lib/data/settings.svelte.js";

  let online = $state(true);

  onMount(() => {
    online = navigator.onLine;
    const update = () => (online = navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  });

  /** Whether the whole dataset is stored locally; while downloading there is nothing to warn about */
  const incompleteData = $derived(localDb.status !== "unknown" && localDb.status !== "ready");
</script>

{#if !online || incompleteData}
  <Sidebar.Footer class="border-t bg-sidebar px-2 py-1.5 text-xs text-muted-foreground">
    {#if !online}
      <span class="flex items-center gap-1.5">
        <span class="icon-[lucide--wifi-off] size-3.5 shrink-0" aria-hidden="true"></span>
        You are offline: the app works from the stored data.
      </span>
    {/if}
    {#if incompleteData}
      <span class="flex items-center gap-1.5">
        <span class="icon-[lucide--database] size-3.5 shrink-0" aria-hidden="true"></span>
        {#if localDb.status === "error"}
          Local storage is unavailable: search only covers the pages you opened.
        {:else}
          Only the pages you visited are stored: search may be incomplete.
        {/if}
      </span>
      {#if online && localDb.status !== "error"}
        {#if localDb.status === "downloading"}
          <span class="flex items-center gap-1.5">
            <span class="icon-[lucide--loader-circle] size-3.5 shrink-0 animate-spin" aria-hidden="true"></span>
            Downloading all data...
          </span>
        {:else}
          <Button size="xs" variant="outline" class="self-start" onclick={() => localDb.download()}>
            Download all data
          </Button>
        {/if}
      {/if}
    {/if}
  </Sidebar.Footer>
{/if}