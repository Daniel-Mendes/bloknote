<script lang="ts">
  import { browser } from "$app/env";
  import { online } from "svelte/reactivity/window";

  // Strictly false: `online.current` is undefined on the server and during the first render, and
  // the chip must not flash on every page load before the connection state is known
  const offline = $derived(browser && online.current === false);
</script>

{#if offline}
  <span
    class="flex shrink-0 items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
    title="You are offline: the app works from the stored data."
  >
    <span class="icon-[lucide--wifi-off] size-3.5 shrink-0" aria-hidden="true"></span>
    Offline
  </span>
{/if}
