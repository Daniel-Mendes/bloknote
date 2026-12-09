<script lang="ts">
  import { Button } from "#components/ui/button/index.js";
  import { Textarea } from "#components/ui/textarea/index.js";
  import { atproto, sameElementRef } from "#lib/data/network/atproto.svelte.js";
  import { loginPrompt } from "#lib/data/login-prompt.svelte.js";
  import PendingSyncBadge from "#lib/components/pending-sync-badge.svelte";
  import type { OsmFeature } from "osm-api";

  let { feature }: { feature: OsmFeature } = $props();

  let commentText = $state("");
  let busy = $state(false);
  let error = $state<string>();
  /** Comment being replied to, when the composer was opened from a reply button (issue #438) */
  let replyTo = $state<(typeof routeComments)[number]>();

  const ref = $derived({ type: feature.type, id: feature.id });
  const routeComments = $derived(atproto.comments.filter((c) => sameElementRef(c.subject, ref)));

  async function onAddComment(event: SubmitEvent) {
    event.preventDefault();
    error = undefined;
    busy = true;
    try {
      await atproto.addComment(
        feature,
        commentText,
        replyTo?.uri && replyTo.cid ? { uri: replyTo.uri, cid: replyTo.cid } : undefined,
      );
      commentText = "";
      replyTo = undefined;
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

{#if !atproto.configured}
  <!-- Not connected: a compact button like the bookmark ui, opening the shared Atmosphere login.
       It stays at the bottom of the page and does not bother people who are not connected (issue #428) -->
  <div class="flex justify-center rounded-md border border-dashed p-3" role="group" aria-label="Comments">
    <Button size="sm" variant="ghost" class="gap-2 text-muted-foreground" onclick={() => loginPrompt.open("atproto")}>
      <span aria-hidden="true" class="icon-[lucide--message-square] shrink-0 size-4"></span>
      Comments
    </Button>
  </div>
{:else}
<section class="flex flex-col gap-3 rounded-md border p-3.5" aria-label="Comments">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 class="text-sm font-semibold">Comments</h2>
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

  <div class="flex flex-col gap-2 border-t pt-3">
    <form class="flex flex-col gap-2" onsubmit={onAddComment}>
      {#if replyTo}
        <p class="flex items-center gap-1 text-xs text-muted-foreground">
          <span class="icon-[lucide--corner-down-right] size-3.5"></span>
          Replying to {replyTo.author ?? "Climber"}
          <button
            type="button"
            class="text-muted-foreground hover:text-destructive"
            title="Cancel reply"
            aria-label="Cancel reply"
            onclick={() => (replyTo = undefined)}
          >
            <span class="icon-[lucide--x] size-3"></span>
          </button>
        </p>
      {/if}
      <Textarea
        rows={2}
        bind:value={commentText}
        placeholder={replyTo ? "Write a reply..." : "Write a comment or route beta..."}
      />
      <Button size="sm" type="submit" variant="outline" class="self-start" disabled={busy || !commentText.trim()}>
        <span class="icon-[lucide--message-square] shrink-0 size-4"></span>
        Post comment
      </Button>
    </form>
  </div>

  {#if routeComments.length > 0}
    <div class="border-t pt-2.5">
      <p class="mb-1.5 text-xs font-medium text-muted-foreground">Comments ({routeComments.length})</p>
      <ul class="space-y-2 text-sm">
        {#each routeComments as comment (comment)}
          <li class="rounded bg-muted/40 p-2">
            <div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {#if comment.reply}
                <span class="icon-[lucide--corner-down-right] size-3.5" title="Reply to another comment"></span>
              {/if}
              <span class="font-medium text-foreground">{comment.author ?? "Climber"}</span>
              <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
              {#if !comment.uri}
                <PendingSyncBadge />
              {/if}
              {#if comment.uri && comment.cid}
                <button
                  type="button"
                  class="ms-auto self-center text-muted-foreground hover:text-foreground"
                  title="Reply"
                  aria-label="Reply"
                  disabled={busy}
                  onclick={() => (replyTo = comment)}
                >
                  <span aria-hidden="true" class="icon-[lucide--reply] shrink-0 size-3.5"></span>
                </button>
              {/if}
              <button
                type="button"
                class={!comment.uri || !comment.cid ? "ms-auto self-center text-muted-foreground hover:text-destructive" : "self-center text-muted-foreground hover:text-destructive"}
                title="Delete comment"
                aria-label="Delete comment"
                disabled={busy}
                onclick={() => onDeleteComment(comment)}
              >
                <span aria-hidden="true" class="icon-[lucide--trash-2] shrink-0 size-3.5"></span>
              </button>
            </div>
            <p class="mt-1 text-sm">{comment.text}</p>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>
{/if}
