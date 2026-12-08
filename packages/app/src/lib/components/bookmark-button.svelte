<script lang="ts">
  import { Button } from "#components/ui/button/index.js";
  import * as Dialog from "#components/ui/dialog/index.js";
  import * as DropdownMenu from "#components/ui/dropdown-menu/index.js";
  import Input from "#components/ui/input/input.svelte";
  import { atproto } from "#lib/data/network/atproto.svelte.js";
  import { loginPrompt } from "#lib/data/login-prompt.svelte.js";
  import { cn } from "#lib/utils.js";
  import type { OsmFeature } from "osm-api";

  let {
    feature,
    labelled = false,
    class: className,
  }: {
    feature: OsmFeature;
    /** Show the "Bookmark"/"Bookmarked" label next to the icon */
    labelled?: boolean;
    class?: string;
  } = $props();

  let busy = $state(false);
  let error = $state<string>();
  let newListOpen = $state(false);
  let newListName = $state("");

  const starred = $derived(atproto.isStarred(feature));

  async function toggle() {
    // Not connected: the click opens the shared Atmosphere login instead (issue #427)
    if (!atproto.configured) {
      loginPrompt.open("atproto");
      return;
    }
    error = undefined;
    busy = true;
    try {
      await atproto.toggleStar(feature);
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not update bookmark";
    } finally {
      busy = false;
    }
  }

  async function toggleList(uri: string, checked: boolean) {
    const list = atproto.lists.find((l) => l.uri === uri);
    if (!list) return;
    error = undefined;
    try {
      if (checked !== listContains(list)) await atproto.toggleListItem(list, feature);
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not update the list";
    }
  }

  function listContains(list: (typeof atproto.lists)[number]): boolean {
    return list.items.some((item) => item.type === feature.type && item.id === feature.id);
  }

  async function createList() {
    error = undefined;
    try {
      const list = await atproto.createList(newListName);
      await atproto.toggleListItem(list, feature);
      newListOpen = false;
      newListName = "";
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not create the list";
    }
  }
</script>

<div class={cn("flex flex-col items-end gap-0.5", className)}>
  {#if error}<span class="text-xs text-destructive">{error}</span>{/if}
  <div class="flex items-center gap-1">
    <Button
      size={labelled ? "xs" : "icon-sm"}
      variant={starred ? "secondary" : "outline"}
      disabled={busy}
      onclick={toggle}
      title={atproto.configured
        ? starred
          ? "Remove from your to-do list"
          : "Add this climb to your to-do list"
        : "Connect Atmosphere to add climbs to your to-do list"}
      aria-label={atproto.configured
        ? starred
          ? "Remove from your to-do list"
          : "Add this climb to your to-do list"
        : "Connect Atmosphere to add climbs to your to-do list"}
    >
      <span class="icon-[lucide--bookmark] shrink-0 size-4" class:text-amber-500={starred}></span>
      {#if labelled}{starred ? "On to-do list" : "To-do"}{/if}
    </Button>
    {#if atproto.configured}
      <DropdownMenu.DropdownMenu>
        <DropdownMenu.DropdownMenuTrigger>
          {#snippet child({ props })}
            <Button
              {...props}
              size="icon-sm"
              variant="outline"
              title="Add to a list"
              aria-label="Add to a list"
            >
              <span class="icon-[lucide--list-plus] shrink-0 size-4"></span>
            </Button>
          {/snippet}
        </DropdownMenu.DropdownMenuTrigger>
        <DropdownMenu.DropdownMenuContent align="end" class="max-h-72 w-56 overflow-y-auto">
          <DropdownMenu.DropdownMenuLabel>Bookmark lists</DropdownMenu.DropdownMenuLabel>
          {#each atproto.lists as list (list.uri ?? list.createdAt ?? list.name)}
            <DropdownMenu.DropdownMenuCheckboxItem
              checked={listContains(list)}
              onCheckedChange={(checked) => list.uri && void toggleList(list.uri, checked)}
            >
              {list.name}
            </DropdownMenu.DropdownMenuCheckboxItem>
          {:else}
            <DropdownMenu.DropdownMenuItem disabled>No lists yet</DropdownMenu.DropdownMenuItem>
          {/each}
          <DropdownMenu.DropdownMenuSeparator />
          <DropdownMenu.DropdownMenuItem
            onclick={() => {
              newListName = "";
              newListOpen = true;
            }}
          >
            <span class="icon-[lucide--plus] shrink-0 size-4"></span>
            New list...
          </DropdownMenu.DropdownMenuItem>
        </DropdownMenu.DropdownMenuContent>
      </DropdownMenu.DropdownMenu>
    {/if}
  </div>
</div>

<Dialog.Dialog bind:open={newListOpen}>
  <Dialog.DialogContent class="sm:max-w-xs">
    <Dialog.DialogHeader>
      <Dialog.DialogTitle>New bookmark list</Dialog.DialogTitle>
      <Dialog.DialogDescription>Group climbs in a named list, like "Summer vacation 2027".</Dialog.DialogDescription>
    </Dialog.DialogHeader>
    <form
      class="flex flex-col gap-3"
      onsubmit={(e) => {
        e.preventDefault();
        void createList();
      }}
    >
      <Input bind:value={newListName} placeholder="List name" autofocus />
      <Button type="submit" size="sm" disabled={!newListName.trim()}>Create list</Button>
    </form>
  </Dialog.DialogContent>
</Dialog.Dialog>
