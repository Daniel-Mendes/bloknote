/**
 * Endpoint priority: overpass.ch first when an API key is available (issue #285 — minutely updated
 * full-planet data), then the official instance, then the private.coffee mirror. Mirrors are not
 * synchronized (issue #149), so callers should still prefer retrying the earlier endpoints; the
 * fallbacks only exist to keep things working when an instance is down. Queries known to run
 * longer than the overpass.ch free plan allows (60 s) opt out via `overpassCh: false`.
 */

const OFFICIAL_ENDPOINT = "https://overpass-api.de/api/interpreter";
const PRIVATE_COFFEE_ENDPOINT = "https://overpass.private.coffee/api/interpreter";

interface OverpassInstance {
  /** Human-readable name used in error messages, so the API key never leaks into them */
  name: string;
  endpoint: string;
}

declare global {
  // Type of `import.meta.env.VITE_…`, statically replaced by Vite at build time in the app.
  // Do not re-declare `ImportMeta.env` here: it conflicts with bun-types' own declaration.
  interface ImportMetaEnv {
    readonly VITE_OVERPASS_CH_API_KEY?: string;
  }
}

/**
 * The overpass.ch API key (issue #285, free for 10,000 queries/month), read from the environment:
 * `VITE_OVERPASS_CH_API_KEY` in the app (baked into the bundle by Vite) or `OVERPASS_CH_API_KEY`
 * in Bun/Node (climbing-data-gen loads `.env.local` from its own directory automatically).
 */
export function overpassChApiKey(): string {
  const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  try {
    return (
      nodeEnv?.OVERPASS_CH_API_KEY ??
      nodeEnv?.VITE_OVERPASS_CH_API_KEY ??
      // No optional chaining on purpose: Vite only statically replaces the exact
      // `import.meta.env.VITE_…` member expression. Under Bun/Node `import.meta.env` is undefined
      // and this throws, which the try/catch turns into an empty key.
      import.meta.env.VITE_OVERPASS_CH_API_KEY ??
      ""
    );
  } catch {
    return "";
  }
}

/** Overpass endpoints in priority order: overpass.ch (with key, unless excluded), official instance, private.coffee. */
export function overpassInstances(includeOverpassCh = true): OverpassInstance[] {
  const apiKey = overpassChApiKey();
  return [
    ...(apiKey && includeOverpassCh
      ? [{ name: "overpass.ch", endpoint: `https://api.overpass.ch/v1/${apiKey}/interpreter` }]
      : []),
    { name: "overpass-api.de", endpoint: OFFICIAL_ENDPOINT },
    { name: "private.coffee", endpoint: PRIVATE_COFFEE_ENDPOINT },
  ];
}

export async function tryOverpassInstances<T>(
  request: (endpoint: string) => Promise<T>,
  {
    onInstanceUsed,
    overpassCh = true,
  }: { onInstanceUsed?: (instance: string) => void; overpassCh?: boolean } = {},
): Promise<T> {
  const failures: string[] = [];

  for (const { name, endpoint } of overpassInstances(overpassCh)) {
    try {
      onInstanceUsed?.(name);
      return await request(endpoint);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") throw error;
      failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  throw new Error(`Overpass failed. ${failures.join("; ")}`);
}
