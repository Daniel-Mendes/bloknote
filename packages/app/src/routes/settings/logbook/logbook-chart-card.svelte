<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "#components/ui/button/index.js";
  import { cn } from "#lib/utils.js";

  let {
    title,
    action,
    expandable = false,
    expanded = false,
    onexpand,
    children,
  }: {
    title: string;
    action?: Snippet;
    /** Clicking the title, the expand icon, or the chart body toggles full width (issue #485, #507) */
    expandable?: boolean;
    expanded?: boolean;
    onexpand?: () => void;
    children: Snippet;
  } = $props();

  /** Clicking the chart body expands it (issue #507): the charts' bars, dots and filter buttons
   * keep their own behavior, so clicks on interactive elements are ignored. Attached with an
   * action: the chart body is not an interactive element, so the click belongs to it. */
  function expandOnClick(node: HTMLElement, toggle?: () => void) {
    let listener: ((event: MouseEvent) => void) | undefined;
    function set(toggle?: () => void) {
      if (listener) node.removeEventListener("click", listener);
      listener = undefined;
      if (!toggle) return;
      listener = (event) => {
        if ((event.target as HTMLElement).closest('a, button, [role="button"]')) return;
        toggle();
      };
      node.addEventListener("click", listener);
    }
    set(toggle);
    return { update: set, destroy: () => set() };
  }
</script>

<section class={cn("flex min-w-0 flex-col gap-2 rounded-md border p-3.5", expanded && "lg:col-span-2")}>
  <div class="flex items-center justify-between gap-2">
    {#if expandable && onexpand}
      <h3 class="min-w-0">
        <button
          type="button"
          class="truncate text-sm font-semibold hover:underline"
          title={expanded ? "Collapse the chart" : "Expand the chart to full width"}
          onclick={onexpand}
        >
          {title}
        </button>
      </h3>
      <div class="flex items-center gap-1">
        {@render action?.()}
        <Button
          size="icon-xs"
          variant="ghost"
          title={expanded ? "Collapse the chart" : "Expand the chart to full width"}
          aria-label={expanded ? "Collapse the chart" : "Expand the chart to full width"}
          onclick={onexpand}
        >
          <span class="icon-[lucide--{expanded ? "minimize-2" : "maximize-2"}] size-3.5"></span>
        </Button>
      </div>
    {:else}
      <h3 class="text-sm font-semibold">{title}</h3>
      {@render action?.()}
    {/if}
  </div>
  <div use:expandOnClick={expandable && onexpand ? onexpand : undefined}>
    {@render children()}
  </div>
</section>
