/**
 * Shared floating tooltip for all charts (issue #517): a single fixed-position instance for the
 * whole app instead of one per chart component. Charts call {@linkcode showChartTooltip} on hover
 * and {@linkcode hideChartTooltip} on leave; the renderer is mounted once in the root layout.
 */
export const chartTooltipState = $state({
  open: false,
  x: 0,
  y: 0,
  title: "",
  lines: [] as string[],
  /** Optional action hint shown under the lines, e.g. "Click to filter" (issue #540) */
  hint: "",
});

/**
 * Shows the shared tooltip at the pointer position, kept inside the viewport. Touch pointers are
 * ignored (issue #581): scrolling or dragging over a chart on mobile fires pointermove and would
 * pop tooltips everywhere. Touch taps trigger the chart's click handlers (filter, open) instead.
 */
export function showChartTooltip(event: PointerEvent, title: string, lines: string[], hint?: string) {
  if (event.pointerType === "touch") return;
  chartTooltipState.open = true;
  chartTooltipState.x = Math.min(Math.max(event.clientX, 70), window.innerWidth - 70);
  chartTooltipState.y = event.clientY - 10;
  chartTooltipState.title = title;
  chartTooltipState.lines = lines;
  chartTooltipState.hint = hint ?? "";
}

export function hideChartTooltip() {
  chartTooltipState.open = false;
}
