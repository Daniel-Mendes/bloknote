<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "#lib/utils.js";

  let {
    title,
    action,
    /** Only the map is resizable vertically (issue #565): the charts keep their natural height */
    resizable = false,
    children,
  }: {
    title: string;
    action?: Snippet;
    resizable?: boolean;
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
</script>

<section class="flex min-w-0 flex-col gap-2 rounded-md border p-3.5">
  <div class="flex items-center justify-between gap-2">
    <h3 class="min-w-0 truncate text-sm font-semibold">{title}</h3>
    {@render action?.()}
  </div>
  <div bind:this={body} style:height={height ? `${height}px` : undefined}>
    {@render children(height)}
  </div>
  <!-- Resizable down and up, map only (issue #565) -->
  {#if resizable}
    <div class="flex justify-center pt-1" use:resizeHandle>
      <div
        class="h-1.5 w-10 cursor-ns-resize rounded-full bg-muted-foreground/25 transition-colors hover:bg-muted-foreground/50"
        title="Drag to resize the map, double-click to reset"
      ></div>
    </div>
  {/if}
</section>
