import { SvelteMap } from "svelte/reactivity";

/** Resolved Bluesky profile names of community record authors, indexed by DID (issue #491) */
const displayNames = new SvelteMap<string, string>();
const resolving = new Set<string>();

/**
 * Display name of the author of a community record (comment, tick, bookmark). The aggregator
 * only knows the author DID: resolve the real name from the public Bluesky profile, falling
 * back to the handle, then to the generic label (issue #491)
 */
export function authorName(author: string | undefined): string {
  if (!author) return "Climber";
  // Handles are shown as is: only the aggregator hands out raw DIDs
  if (!author.startsWith("did:")) return author;
  return displayNames.get(author) ?? resolveName(author);
}

function resolveName(did: string): string {
  if (!resolving.has(did)) {
    resolving.add(did);
    fetch(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`)
      .then((res) => (res.ok ? res.json() : undefined))
      .then((profile?: { displayName?: string; handle?: string }) => {
        // A failed or empty answer is not cached: the next read retries, so a transient network
        // failure must not leave every author as "Climber" until the next reload (issue #552)
        if (profile) displayNames.set(did, profile.displayName || profile.handle || "Climber");
      })
      .catch(() => {})
      .finally(() => setTimeout(() => resolving.delete(did), 60_000));
  }
  return "Climber";
}
