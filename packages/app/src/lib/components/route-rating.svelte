<script lang="ts">
  import { atproto, sameElementRef } from "#lib/data/network/atproto.svelte.js";
  import { fetchOsmSummary } from "#lib/data/network/aggregator.js";
  import { loginPrompt } from "#lib/data/login-prompt.svelte.js";
  import { normalizedRatingToStars, starsToNormalizedRating } from "@bloknote/common";
  import type { OsmFeature } from "osm-api";

  let { feature, community = false }: { feature: OsmFeature; community?: boolean } = $props();

  let busy = $state(false);
  let error = $state<string>();

  const ref = $derived({ type: feature.type, id: feature.id });
  const rating = $derived(atproto.ratings.find((r) => sameElementRef(r.subject, ref)));
  const stars = $derived(rating ? normalizedRatingToStars(rating.rating, 5) : 0);
  /** Community stats fetched from the aggregator (issue #479): undefined while loading or offline */
  const summary = $derived(community ? fetchOsmSummary(feature.type, feature.id) : undefined);

  async function onSetRating(value: number) {
    error = undefined;
    busy = true;
    try {
      await atproto.addRating(feature, starsToNormalizedRating(value, 5));
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not save rating";
    } finally {
      busy = false;
    }
  }

  async function onDeleteRating() {
    if (!rating) return;
    error = undefined;
    busy = true;
    try {
      await atproto.deleteRating(rating);
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not delete rating";
    } finally {
      busy = false;
    }
  }
</script>

<div class="group/rating flex items-center gap-0.5" role="group" aria-label="Your rating">
  {#each [1, 2, 3, 4, 5] as star (star)}
    <button
      type="button"
      class="p-0.5 transition-transform group-hover/rating:scale-110"
      class:cursor-pointer={atproto.configured}
      title={atproto.configured ? `Rate ${star} star${star === 1 ? "" : "s"}` : "Connect Atmosphere to rate"}
      aria-label={atproto.configured ? `Rate ${star} star${star === 1 ? "" : "s"}` : "Connect Atmosphere to rate"}
      disabled={busy}
      onclick={() => {
        // Not connected: offer the shared Atmosphere login like the other ATProto entry points
        // (issue #426)
        if (!atproto.configured) loginPrompt.open("atproto");
        else void onSetRating(star);
      }}
    >
      <span
        class="icon-[lucide--star] shrink-0 size-4"
        class:text-amber-500={star <= stars}
        class:text-muted-foreground={star > stars}
      ></span>
    </button>
  {/each}
  {#if rating && atproto.configured}
    <button
      type="button"
      class="hidden shrink-0 self-center text-muted-foreground group-hover/rating:block hover:text-destructive"
      title="Remove your rating"
      aria-label="Remove your rating"
      disabled={busy}
      onclick={onDeleteRating}
    >
      <span aria-hidden="true" class="icon-[lucide--x] shrink-0 size-3.5"></span>
    </button>
  {/if}
  {#if error}
    <span class="text-xs text-destructive">{error}</span>
  {/if}
  {#if summary}
    {#await summary then summary}
      {@const communityStars =
        summary && summary.ratings.average != null ? Math.round((summary.ratings.average / 120) * 10) / 10 : null}
      {#if summary && summary.ratings.count > 0 && communityStars != null}
        <!-- Community average and vote count from the aggregator (issue #479) -->
        <span
          class="ms-1 flex items-center gap-0.5 text-xs text-muted-foreground"
          title="{summary.ratings.count} rating{summary.ratings.count === 1 ? "" : "s"} from the community"
        >
          <span aria-hidden="true" class="icon-[lucide--star] shrink-0 size-3.5 text-amber-500"></span>
          <span class="tabular-nums">{communityStars}</span>
          <span class="tabular-nums">({summary.ratings.count})</span>
        </span>
      {/if}
      {#if summary && summary.ticks.count > 0}
        <!-- How many people logged an ascent (issue #479) -->
        <span
          class="flex items-center gap-0.5 text-xs text-muted-foreground"
          title="{summary.ticks.count} logged ascent{summary.ticks.count === 1 ? "" : "s"}"
        >
          <span aria-hidden="true" class="icon-[lucide--flag] shrink-0 size-3.5"></span>
          <span class="tabular-nums">{summary.ticks.count}</span>
        </span>
      {/if}
    {/await}
  {/if}
</div>
