<script lang="ts">
  import { layoutLabelYs, LABEL_MIN_Y, type RouteOverlayPath } from "./topo-helpers.js";

  const {
    ratio,
    paths,
    compact = false,
    strokeScale = 1,
    pathOpacity = 1,
    onpathclick,
  }: {
    ratio: number;
    paths: RouteOverlayPath[];
    compact?: boolean;
    /** Multiplies the stroke widths, set by the thickness slider of the viewer (issue #167) */
    strokeScale?: number;
    /** Overall opacity of the paths, set by the transparency slider of the viewer (issue #167) */
    pathOpacity?: number;
    /** Navigates to the route page of a clicked path, keeping the viewer open (issue #167) */
    onpathclick?: (slug: string) => void;
  } = $props();

  const h = $derived(1 / ratio);

  /** Non-stacking y positions of the labels, computed over all the paths of the image (issue #167) */
  const labelYs = $derived.by(() => {
    const labeled = paths.filter((p) => !compact && p.label && p.points[0]);
    const anchors = labeled.map((p) => ({
      // The x is clamped like the template does, so the layout matches what is rendered; the
      // points are normalized to the width, the viewBox is 1 x h, hence the y * h
      x: Math.min(0.9, Math.max(0.1, p.points[0]!.x)),
      y: Math.min(h - 0.01, Math.max(LABEL_MIN_Y, p.points[0]!.y * h)),
    }));
    const widths = labeled.map((p) => 0.03 + p.label!.length * 0.014);
    return new Map(labeled.map((p, index) => [p.slug, layoutLabelYs(anchors, h, widths)[index]!]));
  });
</script>

{#if paths.length > 0}
  <svg viewBox="0 0 1 {h}" class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
    {#each paths as routePath (routePath.slug)}
      {@const points = routePath.points}
      {@const strokeColor = routePath.color ?? (routePath.active ? "#e5484d" : "#2563eb")}
      {@const opacity = pathOpacity * (routePath.active ? 1 : 0.85)}
      {#if points.length > 0}
        <g {opacity}>
          {#each points.slice(1) as point, index (`${index}-${point.x}-${point.y}`)}
            {@const previous = points[index]!}
            <line
              x1={previous.x}
              y1={previous.y * h}
              x2={point.x}
              y2={point.y * h}
              stroke="white"
              stroke-width={compact ? 0.013 : 0.0065 * strokeScale}
              stroke-dasharray={previous.dottedAfter ? "0.018 0.012" : undefined}
            />
            <line
              x1={previous.x}
              y1={previous.y * h}
              x2={point.x}
              y2={point.y * h}
              stroke={strokeColor}
              stroke-width={compact ? 0.007 : 0.0032 * strokeScale}
              stroke-dasharray={previous.dottedAfter ? "0.018 0.012" : undefined}
            />
          {/each}

          {#if onpathclick}
            <!-- Transparent hit line on top of the path: clicking it navigates to the route
                 in the background while the image viewer stays open (issue #167) -->
            {#each points.slice(1) as point, index (`${index}-hit-${point.x}-${point.y}`)}
              {@const previous = points[index]!}
              <line
                x1={previous.x}
                y1={previous.y * h}
                x2={point.x}
                y2={point.y * h}
                stroke="transparent"
                stroke-width={0.03}
                style="pointer-events: stroke; cursor: pointer;"
                role="button"
                tabindex="-1"
                aria-label="Open {routePath.label || "route"}"
                onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onpathclick(routePath.slug)}
                onclick={() => onpathclick(routePath.slug)}
              />
            {/each}
          {/if}

          {#each points as point, index (`${index}-${point.x}-${point.y}`)}
            <circle
              cx={point.x}
              cy={point.y * h}
              r={point.marker ? (compact ? 0.017 : 0.013) : compact ? 0.011 : 0.008}
              fill={routePath.active && routePath.selectedPoint === index
                ? "#f59e0b"
                : point.marker
                  ? "#2563eb"
                  : strokeColor}
              stroke="white"
              stroke-width={compact ? 0.005 : 0.004}
            />
            <!-- Bolts (B) and anchors (A) are implied on every route: their letters are noise
                 on the image and are not rendered (issue #167) -->
            {#if !compact && point.marker && point.marker !== "B" && point.marker !== "A"}
              <text
                x={point.x + 0.015}
                y={point.y * h - 0.012}
                fill="white"
                stroke="#111827"
                stroke-width="0.003"
                paint-order="stroke"
                font-size="0.035"
                font-weight="bold">{point.marker}</text
              >
            {/if}
          {/each}

          {#if !compact && routePath.label && points[0]}
            <!-- The label is clamped inside the image so long route names do not overflow, and
                 positioned by layoutLabelYs so names do not stack on top of each other (issue #167) -->
            <text
              x={Math.min(0.9, Math.max(0.1, points[0].x))}
              y={labelYs.get(routePath.slug) ?? Math.min(h - 0.01, Math.max(LABEL_MIN_Y, points[0].y * h + 0.04))}
              text-anchor="middle"
              fill="white"
              stroke="#111827"
              stroke-width="0.004"
              paint-order="stroke"
              font-size="0.028"
              font-weight="600">{routePath.label}</text
            >
          {/if}
        </g>
      {/if}
    {/each}
  </svg>
{/if}
