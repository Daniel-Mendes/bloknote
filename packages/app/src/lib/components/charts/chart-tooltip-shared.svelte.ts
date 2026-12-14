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

/** Shows the shared tooltip at the pointer position, kept inside the viewport */
export function showChartTooltip(x: number, y: number, title: string, lines: string[], hint?: string) {
  chartTooltipState.open = true;
  chartTooltipState.x = Math.min(Math.max(x, 70), window.innerWidth - 70);
  chartTooltipState.y = y - 10;
  chartTooltipState.title = title;
  chartTooltipState.lines = lines;
  chartTooltipState.hint = hint ?? "";
}

export function hideChartTooltip() {
  chartTooltipState.open = false;
}
