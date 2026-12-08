<script lang="ts">
  import type { Snippet } from "svelte";
  import Loader from "./ui/loader.svelte";

  let { children, placeholder = "h-24" }: { children: Snippet; placeholder?: string } = $props();

  /**
   * Renders the children only once the browser has idle time (issue #434): the heavy sections
   * (charts, big tables) otherwise extend hydration into one long task, delaying every
   * interaction for several hundred ms. The placeholder keeps the layout stable meanwhile.
   */
  let ready = $state(false);
  $effect(() => {
    if (typeof requestIdleCallback === "function") {
      const handle = requestIdleCallback(() => (ready = true), { timeout: 1500 });
      return () => cancelIdleCallback(handle);
    }
    const handle = setTimeout(() => (ready = true), 200);
    return () => clearTimeout(handle);
  });
</script>

{#if ready}
  {@render children()}
{:else}
  <Loader class={placeholder} />
{/if}
