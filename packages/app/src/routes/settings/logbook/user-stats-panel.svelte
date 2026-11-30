<script lang="ts">
  import { resolve } from "$app/paths";
  import { atproto } from "#lib/data/network/atproto.svelte.js";
  import { computeUserStats, type ClimbingGradeRef, type OsmElementRef } from "@bloknote/common";
  import PendingSyncBadge from "#lib/components/pending-sync-badge.svelte";
  import { localDb } from "#lib/data/db/local-db.svelte.js";
  import { getGrade, getGradeReference } from "@bloknote/osm-climbing";
  import { convertGrade, getScale } from "@bloknote/holy-grade";
  import { gradingScales } from "#lib/data/grading-scales.svelte.js";
  import type { Grade } from "#lib/types.js";

  type ResolvedRef = { slug: string; name?: string; grade?: Grade; gradeRef?: number; style?: string };

  /**
   * Converts a grade to the single display scale of its discipline: the preferred scale, falling
   * back to the location-based and worldwide defaults (issue #188). Grades of disciplines without
   * a preference (ice, aid, danger) are kept as written.
   */
  function displayGrade(grade: Grade): Grade {
    if (grade.scale === "unknown") return grade;
    const scale = getScale(grade.scale);
    if (!scale || (scale.gradeType !== "route" && scale.gradeType !== "boulder" && scale.gradeType !== "viaFerrata")) {
      return grade;
    }
    const targetId = gradingScales.effective(scale.gradeType);
    if (targetId === grade.scale) return grade;
    const target = getScale(targetId);
    const converted = target ? convertGrade(grade.v, scale, target) : undefined;
    return converted && target ? { v: converted, scale: target.id } : grade;
  }

  /** Ticks and stars resolved against the local database: the route's slug, name, and grade */
  let resolvedRefs = $state<Record<string, ResolvedRef>>({});

  /** Ticks pointing at an OSM element: subject-less ticks (routes not on OSM yet) are excluded */
  const osmTicks = $derived(atproto.ticks.filter((t) => t.subject));

  const osmRefs = $derived([
    ...new Set([...osmTicks, ...atproto.stars].map((entry) => `${entry.subject!.type}-${entry.subject!.id}`)),
  ]);

  $effect(() => {
    const refs = osmRefs;
    if (!localDb.ready || refs.length === 0) return;
    void localDb.getByOsmRefs(refs).then((entries) => {
      resolvedRefs = Object.fromEntries(
        Object.entries(entries).map(([ref, entry]) => {
          const tags = "tags" in entry.data ? (entry.data.tags ?? {}) : {};
          return [
            ref,
            {
              slug: entry.slug,
              name: tags.name,
              grade: getGrade(tags)?.v,
              gradeRef: getGradeReference(tags),
            },
          ];
        }),
      );
    });
  });

  const refKey = (subject: OsmElementRef) => `${subject.type}-${subject.id}`;

  /** Grade of a tick's route in the display scale, resolved against the local database */
  function gradeLookup(subject: OsmElementRef): ClimbingGradeRef | undefined {
    const grade = resolvedRefs[refKey(subject)]?.grade;
    if (!grade || grade.scale === "unknown") return undefined;
    const displayed = displayGrade(grade);
    if (displayed.scale === "unknown") return undefined;
    return { scale: displayed.scale, value: displayed.v };
  }

  const stats = $derived(computeUserStats(atproto.ticks, gradeLookup));

  function refHref(type: string, id: number): string {
    const resolved = resolvedRefs[`${type}-${id}`];
    return resolved
      ? resolve("/world/[...slug]", { slug: resolved.slug })
      : `${resolve("/world/[...slug]", { slug: "" })}?id=${type}-${id}`;
  }

  const sessionCount = $derived(
    new Set(
      atproto.ticks
        .map((t) => t.climbedAt)
        .filter((day): day is string => !!day)
        .map((day) => day.slice(0, 10)),
    ).size,
  );
  const routeCount = $derived(new Set(osmTicks.map((t) => refKey(t.subject!))).size);
</script>

{#if atproto.configured || atproto.ticks.length > 0 || atproto.stars.length > 0 || atproto.comments.length > 0 || atproto.ratings.length > 0}
  <section class="flex flex-col gap-4 border-t py-6">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="font-medium">Your climbing stats</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          {stats.totalTicks} ticks ({stats.totalSends} sends, {stats.totalAttempts} attempts) · {routeCount} routes ·
          {sessionCount} sessions · {atproto.stars.length} bookmarked · {atproto.comments.length} comments ·
          {atproto.ratings.length} ratings
        </p>
      </div>
    </div>

    <!-- The charts were removed; they will be redone from scratch in a future release -->
    <div class="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
      <span class="icon-[lucide--chart-column] size-4 shrink-0" aria-hidden="true"></span>
      Charts are coming in a future release.
    </div>

    {#if atproto.stars.length > 0}
      <div>
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Bookmarked climbs</h3>
        <ul class="mt-1.5 flex flex-wrap gap-2 text-sm">
          {#each atproto.stars as star (star)}
            <li>
              <a
                href={refHref(star.subject.type, star.subject.id)}
                class="inline-flex rounded border px-2 py-0.5 text-xs hover:bg-muted"
              >
                {resolvedRefs[`${star.subject.type}-${star.subject.id}`]?.name ??
                  star.label ??
                  `${star.subject.type}/${star.subject.id}`}
              </a>
              {#if !star.uri}
                <PendingSyncBadge />
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </section>
{/if}
