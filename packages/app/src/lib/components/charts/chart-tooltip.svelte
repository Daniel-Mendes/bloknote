<script lang="ts">
  import type { Snippet } from "svelte";

  /**
   * Floating chart tooltip (issue #485): rendered inside a `relative` chart wrapper at the pointer
   * coordinates passed by the chart, shown above the anchor point by default.
   */
  let {
    x = 0,
    y = 0,
    above = true,
    children,
  }: {
    x?: number;
    y?: number;
    above?: boolean;
    children: Snippet;
  } = $props();
</script>

<div
  role="tooltip"
  class="pointer-events-none absolute z-50 max-w-64 -translate-x-1/2 rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md"
  class:-translate-y-full={above}
  style:left="{x}px"
  style:top="{y}px"
>
  {@render children()}
</div>