<script lang="ts">
  import { getAppState } from "#lib/data/app-state.js";
  import { ensureNodeInTree } from "#lib/data/tree.js";
  import { Select } from "#components/ui/select/index.js";
  import HolyGrade from "#components/grade/holy-grade.svelte";
  import EditableGradeValue from "#components/editable/editable-grade-value.svelte";
  import {
    CLIMBING_STYLE_OPTIONS,
    getClimbingStyles,
    getGrade,
    getLength,
    ROUTE_STYLE_LABELS,
    scaleIdToTag,
  } from "@bloknote/osm-climbing";
  import type { Key, OsmFeature } from "osm-api";
  import type { Grade } from "#lib/types.js";
  import TickLength from "./tick-length.svelte";

  /**
   * Inline editors for the map info behind a tick (issue #408): route grade, style and length.
   * Items the OSM route is missing can be filled in right from the ticks list, with the same lazy
   * integration as `tick-length.svelte`: the route enters the app tree on first edit, so the
   * pending tag changes can be reviewed, undone and pushed with the app changesets. Once
   * integrated, the values are read live from the tree and the editors show the pushed state.
   */
  let {
    slug,
    name,
    grade,
    style,
    length,
    gradeHint,
  }: {
    slug: string;
    /** Route name, for the accessible labels */
    name: string;
    /** Route info resolved from the map data, shown until the live tree values take over */
    grade?: Grade;
    style?: string;
    length?: number;
    /** Grade from the logbook entry, prefilled when the route does not have one yet */
    gradeHint?: string;
  } = $props();

  const appState = getAppState();

  /** The live route, absent from the tree until the first edit integrates it */
  const feature = $derived(appState.tree.getReactiveNode(slug)?.feature as OsmFeature | undefined);
  const tags = $derived(feature?.tags ?? {});
  const liveGrade = $derived(feature ? getGrade(tags)?.v : undefined);
  const liveLength = $derived(feature ? getLength(tags) : undefined);

  const shownGrade = $derived(liveGrade ?? grade);
  const shownLength = $derived(liveLength ?? length);
  const shownStyle = $derived((feature ? getClimbingStyles(tags)[0]?.key : undefined) ?? style ?? "sport");

  /** Styles set with a single `climbing:<style>=yes` tag; via ferrata needs its dedicated tags */
  const STYLE_EDIT_OPTIONS = CLIMBING_STYLE_OPTIONS.filter(([key]) => key !== "viaferrata");

  let integrated: Promise<unknown> | undefined;

  function integrate(): Promise<unknown> {
    return (integrated ??= ensureNodeInTree(slug, appState));
  }

  /** Grade edits from the shared picker (issue #513): the route enters the tree on first edit */
  function patchTags(patch: { set?: Partial<Record<Key, string>>; remove?: Key[] }) {
    void integrate().then(() => appState.applyTagPatch(slug, patch));
  }

  /**
   * The grade handed to the shared picker: the live tree value when the route is integrated,
   * otherwise the resolved map-data grade with its tag inferred from the scale. Empty tags stand
   * in for the feature until the first edit integrates it (only its tags are read).
   */
  const pickerGrade = $derived.by(() => {
    if (feature) return getGrade(tags);
    if (!grade || grade.scale === "unknown") return undefined;
    return { v: grade, source: scaleIdToTag(grade.scale) ?? ("climbing:grade" as const) };
  });

  function setStyle(key: string) {
    void integrate().then(() => {
      appState.applyTagPatch(slug, {
        set: { [`climbing:${key}` as Key]: "yes" },
        remove: STYLE_EDIT_OPTIONS.flatMap(([other]) =>
          other !== key && tags[`climbing:${other}` as Key] !== undefined ? [`climbing:${other}` as Key] : [],
        ),
      });
    });
  }
</script>

{#if appState.osmUser.loggedIn}
  <!-- The shared grade picker (issue #513): no text input, grades are picked from a list -->
  <EditableGradeValue feature={feature ?? {}} grade={pickerGrade} featureSlug={slug} onpatch={patchTags} />
{:else if shownGrade}
  <HolyGrade class="text-xs font-semibold" grade={shownGrade} />
{:else if gradeHint}
  <span class="text-xs text-muted-foreground">{gradeHint}</span>
{/if}
{#if appState.osmUser.loggedIn}
  <Select
    aria-label="Route style of {name}"
    class="w-auto text-[11px]"
    value={shownStyle}
    onchange={(e) => setStyle((e.target as HTMLSelectElement).value)}
  >
    {#each STYLE_EDIT_OPTIONS as [key, label] (key)}
      <option value={key}>{label}</option>
    {/each}
  </Select>
{:else if style}
  <span class="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
    {ROUTE_STYLE_LABELS[style] ?? style}
  </span>
{/if}
<TickLength {slug} length={shownLength} />
