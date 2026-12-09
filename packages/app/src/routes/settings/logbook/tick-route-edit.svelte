<script lang="ts">
  import { getAppState } from "#lib/data/app-state.js";
  import { ensureNodeInTree } from "#lib/data/tree.js";
  import { Input } from "#components/ui/input/index.js";
  import { Select } from "#components/ui/select/index.js";
  import HolyGrade from "#components/grade/holy-grade.svelte";
  import { tickGradeTags } from "#lib/data/parse/tick-grade.js";
  import {
    CLIMBING_STYLE_OPTIONS,
    getClimbingStyles,
    getGrade,
    getLength,
    ROUTE_STYLE_LABELS,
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

  /**
   * Sets the route grade from a logbook-style string ("6a", "5.10a", "E1 5b", ...): the specific
   * OSM grade tags when the scale is recognized, the generic `climbing:grade` tag otherwise (the
   * same tags the "Add to OSM" dialog imports)
   */
  function setGrade(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    void integrate().then(() => {
      appState.applyTagPatch(slug, {
        set: Object.fromEntries(tickGradeTags(trimmed).map((tag) => [tag.key, tag.value])) as Partial<
          Record<Key, string>
        >,
      });
    });
  }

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

{#if shownGrade}
  <HolyGrade class="text-xs font-semibold" grade={shownGrade} />
{:else if appState.osmUser.loggedIn}
  <Input
    class="w-auto text-xs"
    value={gradeHint ?? ""}
    placeholder="Grade"
    aria-label="Route grade of {name}"
    onchange={(e) => setGrade((e.target as HTMLInputElement).value)}
  />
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
