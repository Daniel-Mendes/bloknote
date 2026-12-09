<script lang="ts">
  import { resolve } from "$app/paths";
  import { cn } from "#lib/utils.js";

  const { class: className }: { class?: string } = $props();
  /** Static assets have no typed route: build the path from the app base */
  const base = `${resolve("/").replace(/\/$/, "")}`;
</script>

<!-- Colibri (colibri.social) emblem, downloaded from colibri.social/favicon.svg (issue #367) -->
<img
  src={`${base}/colibri.svg`}
  alt=""
  class={cn("size-4 shrink-0 rounded-full", className)}
  aria-hidden="true"
/>
