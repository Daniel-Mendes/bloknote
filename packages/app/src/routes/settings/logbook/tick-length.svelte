<script lang="ts">
  import { getAppState } from "#lib/data/app-state.js";
  import { ensureNodeInTree } from "#lib/data/tree.js";
  import EditableTextarea from "#components/editable/editable-textarea.svelte";

  /**
   * Click-to-edit `climbing:length` of the route behind a tick, used by the logbook "Length" view
   * (issue #398): the same hidden-input pattern as the route pages, with the route integrated
   * into the app tree on first edit so the pending tag change can be pushed with the app changesets.
   */
  let {
    slug,
    length,
  }: {
    slug: string;
    length?: number;
  } = $props();

  const appState = getAppState();
  let integrated: Promise<unknown> | undefined;

  function setLength(input: string) {
    const value = input.trim().replace(",", ".");
    const match = value.match(/^(\d+(?:\.\d+)?)\s*m?$/);
    if (value && !match) return;
    integrated ??= ensureNodeInTree(slug, appState);
    void integrated.then((node) => {
      if (!node) return;
      appState.setTag(slug, "climbing:length", match?.[1]);
    });
  }
</script>

<span class="flex items-baseline gap-0.5 text-xs text-muted-foreground" title="Route length">
  <EditableTextarea
    singleLine
    class="cursor-pointer px-1 -mx-1 focus:cursor-text"
    value={length === undefined ? "" : `${length}`}
    placeholder="Length"
    oninput={(event) => setLength(event.currentTarget.value)}
  />
  m
</span>
