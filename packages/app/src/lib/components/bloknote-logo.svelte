<script lang="ts">
  import { cn } from "#lib/utils.js";

  const { class: className }: { class?: string } = $props();

  /** Loaded on demand and inlined raw so the SVG is responsive and follows dark mode (#394) */
  const loadLogo = import.meta.glob<string>("../../../static/logo.svg", {
    query: "?raw",
    import: "default",
  })["../../../static/logo.svg"];

  let svg = $state<string>();
  if (loadLogo) loadLogo().then((m) => (svg = m.replace(/<\?xml[^?]*\?>\s*/, "")));
</script>

<span class={cn("size-6 shrink-0 [&>svg]:size-full", className)} aria-hidden="true">
  {@html svg}
</span>

