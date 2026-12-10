<script lang="ts">
  import { SvelteMap, SvelteSet } from "svelte/reactivity";
  import { Button } from "#components/ui/button/index.js";
  import { Textarea } from "#components/ui/textarea/index.js";
  import { atproto, sameElementRef } from "#lib/data/network/atproto.svelte.js";
  import { fetchOsmComments } from "#lib/data/network/aggregator.js";
  import { loginPrompt } from "#lib/data/login-prompt.svelte.js";
  import PendingSyncBadge from "#lib/components/pending-sync-badge.svelte";
  import type { LocalCommentEntry } from "#lib/data/network/atproto.svelte.js";
  import type { OsmFeature } from "osm-api";

  let { feature }: { feature: OsmFeature } = $props();

  type ReplyTarget = { uri: string; cid: string; author?: string };

  interface DisplayComment {
    uri?: string;
    cid?: string;
    /** Handle for own comments, a raw DID for the community ones (the aggregator does not resolve handles yet) */
    author?: string;
    text: string;
    createdAt: string;
    /** Comment written in this client, possibly not synced to the PDS yet */
    pending: boolean;
    /** Comment of the logged-in user: it can be deleted and replied to */
    own: boolean;
    reply?: unknown;
  }

  let commentText = $state("");
  let busy = $state(false);
  let error = $state<string>();
  /** Comment being replied to, when the composer was opened from a reply button (issue #438) */
  let replyTo = $state<ReplyTarget>();

  const ref = $derived({ type: feature.type, id: feature.id });
  const localComments = $derived(atproto.comments.filter((c) => sameElementRef(c.subject, ref)));
  /** Community comments indexed by the aggregator (issue #479): undefined while loading or offline */
  const remoteComments = $derived(fetchOsmComments(feature.type, feature.id));
  /** Tombstones hiding deleted comments from the cached community list until it is refetched */
  const deletedUris = new SvelteSet<string>();

  function toDisplay(entry: LocalCommentEntry): DisplayComment {
    return {
      uri: entry.uri,
      cid: entry.cid,
      author: entry.author,
      text: entry.text,
      createdAt: entry.createdAt,
      pending: !entry.uri,
      own: true,
      reply: entry.reply,
    };
  }

  function authorLabel(comment: { author?: string; own?: boolean }): string {
    if (!comment.author) return "Climber";
    // Own comments carry the handle: show the display name shown on Bluesky (issue #491)
    if (comment.own) return atproto.displayName ?? comment.author;
    // The aggregator only knows the author DID: resolve the real name from the public Bluesky
    // profile, falling back to the handle, then to the generic label (issue #491)
    if (!comment.author.startsWith("did:")) return comment.author;
    return displayNames.get(comment.author) ?? resolveDisplayName(comment.author);
  }

  /** Resolved display names of community comment authors, indexed by DID (issue #491) */
  const displayNames = new SvelteMap<string, string>();
  const resolvingNames = new Set<string>();

  function resolveDisplayName(did: string): string {
    if (!resolvingNames.has(did)) {
      resolvingNames.add(did);
      fetch(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`)
        .then((res) => (res.ok ? res.json() : undefined))
        .then((profile?: { displayName?: string; handle?: string }) => {
          displayNames.set(did, profile?.displayName || profile?.handle || "Climber");
        })
        .catch(() => displayNames.set(did, "Climber"));
    }
    return "Climber";
  }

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

  async function onDeleteComment(comment: DisplayComment) {
    const entry = localComments.find((c) => c.uri === comment.uri);
    if (!entry) return;
    if (entry.uri) deletedUris.add(entry.uri);
    error = undefined;
    busy = true;
    try {
      await atproto.deleteComment(entry);
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not delete comment";
    } finally {
      busy = false;
    }
  }
</script>

{#await remoteComments then remote}
  {@const localUris = new Set(localComments.map((c) => c.uri).filter((uri) => uri !== undefined))}
  {@const merged = (remote
    ? [
        ...localComments.filter((c) => !c.uri || !deletedUris.has(c.uri)).map(toDisplay),
        ...remote
          .filter((c) => !localUris.has(c.uri) && !deletedUris.has(c.uri))
          .map(
            (c): DisplayComment => ({
              uri: c.uri,
              cid: c.cid,
              author: c.author,
              text: c.text,
              createdAt: c.created_at,
              pending: false,
              own: false,
            }),
          ),
      ]
    : localComments.map(toDisplay)
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt))}

  {#if merged.length === 0 && !atproto.configured}
    <!-- Not connected and nothing shared to show: a compact button like the bookmark ui, opening
         the shared Atmosphere login. It stays at the bottom of the page and does not bother people
         who are not connected (issue #428) -->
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
        {#if !atproto.configured}
          <Button
            size="sm"
            variant="ghost"
            class="gap-2 text-muted-foreground"
            onclick={() => loginPrompt.open("atproto")}
          >
            <span aria-hidden="true" class="icon-[lucide--message-square] shrink-0 size-4"></span>
            Comment
          </Button>
        {/if}
      </div>

      {#if error}
        <p class="text-xs text-destructive">{error}</p>
      {/if}

      {#if atproto.configured}
        <div class="flex flex-col gap-2 border-t pt-3">
          <form class="flex flex-col gap-2" onsubmit={onAddComment}>
            {#if replyTo}
              <p class="flex items-center gap-1 text-xs text-muted-foreground">
                <span class="icon-[lucide--corner-down-right] size-3.5"></span>
                Replying to {authorLabel(replyTo)}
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
      {/if}

      {#if merged.length > 0}
        <div class="border-t pt-2.5">
          <p class="mb-1.5 text-xs font-medium text-muted-foreground">Comments ({merged.length})</p>
          <ul class="space-y-2 text-sm">
            {#each merged as comment (comment.uri ?? `local-${comment.createdAt}-${comment.text}`)}
              <li class="rounded bg-muted/40 p-2">
                <div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {#if comment.reply}
                    <span class="icon-[lucide--corner-down-right] size-3.5" title="Reply to another comment"></span>
                  {/if}
                  <span class="font-medium text-foreground" title={comment.author}>{authorLabel(comment)}</span>
                  <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
                  {#if comment.pending}
                    <PendingSyncBadge />
                  {/if}
                  {#if atproto.configured && comment.uri && comment.cid}
                    <button
                      type="button"
                      class="ms-auto self-center text-muted-foreground hover:text-foreground"
                      title="Reply"
                      aria-label="Reply"
                      disabled={busy}
                      onclick={() => (replyTo = { uri: comment.uri!, cid: comment.cid!, author: comment.author })}
                    >
                      <span aria-hidden="true" class="icon-[lucide--reply] shrink-0 size-3.5"></span>
                    </button>
                  {/if}
                  {#if comment.own}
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
                  {/if}
                </div>
                <p class="mt-1 text-sm">{comment.text}</p>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </section>
  {/if}
{/await}
