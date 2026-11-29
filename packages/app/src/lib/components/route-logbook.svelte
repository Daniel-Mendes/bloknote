<script lang="ts">
  import { resolve } from "$app/paths";
  import { Button } from "#components/ui/button/index.js";
  import { Textarea } from "#components/ui/textarea/index.js";
  import { atproto, sameElementRef } from "#lib/data/network/atproto.svelte.js";
  import PendingSyncBadge from "#lib/components/pending-sync-badge.svelte";
  import type { OsmFeature } from "osm-api";

  let { feature }: { feature: OsmFeature } = $props();

  let commentText = $state("");
  let busy = $state(false);
  let error = $state<string>();

  const ref = $derived({ type: feature.type, id: feature.id });
  const routeComments = $derived(atproto.comments.filter((c) => sameElementRef(c.subject, ref)));

  async function onAddComment(event: SubmitEvent) {
    event.preventDefault();
    error = undefined;
    busy = true;
    try {
      await atproto.addComment(feature, commentText);
      commentText = "";
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not post comment";
    } finally {
      busy = false;
    }
  }

  async function onDeleteComment(comment: (typeof routeComments)[number]) {
    error = undefined;
    busy = true;
    try {
      await atproto.deleteComment(comment);
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not delete comment";
    } finally {
      busy = false;
    }
  }
</script>

<section class="flex flex-col gap-3 rounded-md border p-3.5" aria-label="Comments">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 class="text-sm font-semibold">Comments</h2>
    {#if !atproto.configured}
      <a href={resolve("/settings/account")} class="text-xs text-primary hover:underline">
        Connect Atmosphere to comment &amp; rate
      </a>
    {/if}
  </div>

  <p class="text-xs text-muted-foreground">
    Comments and bookmarks are currently private: only you can see them. Follow
    <a
      class="underline underline-offset-2"
      href="https://github.com/ecstrema/bloknote/issues/172"
      target="_blank"
      rel="noreferrer">issue #172</a
    >
    for shared, live comments across apps.
  </p>

  {#if error}
    <p class="text-xs text-destructive">{error}</p>
  {/if}

  {#if atproto.configured}
    <div class="flex flex-col gap-2 border-t pt-3">
      <form class="flex flex-col gap-2" onsubmit={onAddComment}>
        <Textarea rows={2} bind:value={commentText} placeholder="Write a comment or route beta..." />
        <Button size="sm" type="submit" variant="outline" class="self-start" disabled={busy || !commentText.trim()}>
          <span class="icon-[lucide--message-square] shrink-0 size-4"></span>
          Post comment
        </Button>
      </form>
    </div>
  {/if}

  {#if routeComments.length > 0}
    <div class="border-t pt-2.5">
      <p class="mb-1.5 text-xs font-medium text-muted-foreground">Comments ({routeComments.length})</p>
      <ul class="space-y-2 text-sm">
        {#each routeComments as comment (comment)}
          <li class="rounded bg-muted/40 p-2">
            <div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span class="font-medium text-foreground">{comment.author ?? "Climber"}</span>
              <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
              {#if !comment.uri}
                <PendingSyncBadge />
              {/if}
              {#if atproto.configured}
                <button
                  type="button"
                  class="ms-auto self-center text-muted-foreground hover:text-destructive"
                  title="Delete comment"
                  aria-label="Delete comment"
                  disabled={busy}
                  onclick={() => onDeleteComment(comment)}
                >
                  <span aria-hidden="true" class="icon-[lucide--trash-2] shrink-0 size-3.5"></span>
                </button>
              {/if}
            </div>
            <p class="mt-1 text-sm">{comment.text}</p>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>
