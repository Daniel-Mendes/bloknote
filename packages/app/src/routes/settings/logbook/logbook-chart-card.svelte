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
    /** Receives the dragged height in px, or undefined at the natural size (issue #508) */
    children: Snippet<[number | undefined]>;
  } = $props();

  /** Vertical size dragged with the bottom handle (issue #508): undefined shows the natural height */
  let height = $state<number>();
  let body = $state<HTMLElement>();

  const MIN_HEIGHT = 120;
  const MAX_HEIGHT = 640;

  /** Bottom resize handle (issue #508): drag changes the height, double-click resets it */
  function resizeHandle(node: HTMLElement) {
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      node.setPointerCapture(event.pointerId);
      const startY = event.clientY;
      const start = body?.offsetHeight ?? 200;
      const move = (moveEvent: PointerEvent) => {
        height = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, start + (moveEvent.clientY - startY)));
      };
      const up = () => {
        node.removeEventListener("pointermove", move);
        node.removeEventListener("pointerup", up);
        node.removeEventListener("pointercancel", up);
      };
      node.addEventListener("pointermove", move);
      node.addEventListener("pointerup", up);
      node.addEventListener("pointercancel", up);
    };
    const dblclick = () => (height = undefined);
    node.addEventListener("pointerdown", down);
    node.addEventListener("dblclick", dblclick);
    return {
      destroy: () => {
        node.removeEventListener("pointerdown", down);
        node.removeEventListener("dblclick", dblclick);
      },
    };
  }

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
  <div use:expandOnClick={expandable && onexpand ? onexpand : undefined} bind:this={body} style:height={height ? `${height}px` : undefined}>
    {@render children(height)}
  </div>
  <!-- Resizable down and up (issue #508) -->
  <div class="flex justify-center pt-1" use:resizeHandle>
    <div
      class="h-1.5 w-10 cursor-ns-resize rounded-full bg-muted-foreground/25 transition-colors hover:bg-muted-foreground/50"
      title="Drag to resize the chart, double-click to reset"
    ></div>
  </div>
</section>
