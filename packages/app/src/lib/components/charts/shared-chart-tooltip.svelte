<script lang="ts">
  /** The single renderer of the shared chart tooltip (issue #517), mounted in the root layout */
  import { chartTooltipState } from "./chart-tooltip-shared.svelte.js";
</script>

{#if chartTooltipState.open}
  <div
    role="tooltip"
    class="pointer-events-none fixed z-50 max-w-64 -translate-x-1/2 -translate-y-full rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md"
    style:left="{chartTooltipState.x}px"
    style:top="{chartTooltipState.y}px"
  >
    <p class="font-medium">{chartTooltipState.title}</p>
    {#each chartTooltipState.lines as line (line)}
      <p class="text-muted-foreground">{line}</p>
    {/each}
  </div>
{/if}
