<script lang="ts">
  // The shell (sidebar, header) moved into the root layout (issue #497): the map pages only add
  // the edit overlays, which are world-specific
  import type { Snippet } from "svelte";
  import OsmChanges from "#components/shell/osm-changes.svelte";
  import EditButton from "#components/shell/edit-button.svelte";

  const { children }: { children: Snippet } = $props();
</script>

{@render children?.()}
<OsmChanges />
<EditButton />

