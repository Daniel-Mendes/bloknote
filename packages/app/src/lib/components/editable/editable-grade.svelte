<script lang="ts">
  import EditableGradeValue from "./editable-grade-value.svelte";
  import type { Key, OsmFeature } from "osm-api";
  import EditableTooltip from "./editable-tooltip.svelte";
  import type { WithSourceTag } from "@bloknote/osm-climbing";
  import type { Grade } from "#lib/types.js";

  const {
    grade,
    feature,
    featureSlug,
    gradedProject = false,
    onpatch,
  }: {
    grade: WithSourceTag<Grade> | undefined;
    feature: OsmFeature;
    featureSlug: string;
    gradedProject?: boolean;
    onpatch?: (patch: { set?: Partial<Record<Key, string>>; remove?: Key[] }) => void;
  } = $props();
</script>

<EditableTooltip>
  {#snippet children(props)}
    <div class="inline-flex items-center" {...props}>
      <EditableGradeValue {feature} {grade} {featureSlug} {gradedProject} {onpatch} />
    </div>
  {/snippet}
</EditableTooltip>
