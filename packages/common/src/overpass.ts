/**
 * Endpoint priority: overpass.ch first when an API key is available (issue #285 — minutely updated
 * full-planet data), then the official instance, then the private.coffee mirror. Mirrors are not
 * synchronized (issue #149), so callers should still prefer retrying the earlier endpoints; the
 * fallbacks only exist to keep things working when an instance is down or rejects the query
 * (e.g. the overpass.ch free plan caps timeout at 60 s and maxsize at 256 MiB, which the
 * worldwide climbing-data queries exceed on purpose).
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
  interface ImportMetaEnv {
    readonly VITE_OVERPASS_CH_API_KEY?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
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

/** What the overpass.ch free plan can run (issue #285): 10,000 queries/month, 60 s timeout, 256 MiB maxsize */
const OVERPASS_CH_PLAN = { maxTimeout: 60, maxMaxsize: 256 } as const;

/** The [timeout:…] and [maxsize:…] a query declares. Queries without a declared timeout default to 60 s. */
function declaredLimits(query: string): { timeout: number; maxsize: number } {
  return {
    timeout: Number(query.match(/\[timeout:(\d+)\]/)?.[1] ?? OVERPASS_CH_PLAN.maxTimeout),
    maxsize: Number(query.match(/\[maxsize:(\d+)\]/)?.[1] ?? 0),
  };
}

/** False when the query declares more than the overpass.ch plan allows: the instance would just fail it */
function overpassChCanRun(query?: string): boolean {
  if (!query) return true;
  const { timeout, maxsize } = declaredLimits(query);
  return timeout <= OVERPASS_CH_PLAN.maxTimeout && maxsize <= OVERPASS_CH_PLAN.maxMaxsize;
}

/** Overpass endpoints in priority order: overpass.ch (with key), official instance, private.coffee. */
export function overpassInstances(query?: string): OverpassInstance[] {
  const apiKey = overpassChApiKey();
  return [
    ...(apiKey && overpassChCanRun(query)
      ? [{ name: "overpass.ch", endpoint: `https://api.overpass.ch/v1/${apiKey}/interpreter` }]
      : []),
    { name: "overpass-api.de", endpoint: OFFICIAL_ENDPOINT },
    { name: "private.coffee", endpoint: PRIVATE_COFFEE_ENDPOINT },
  ];
}

export async function tryOverpassInstances<T>(
  request: (endpoint: string) => Promise<T>,
  { onInstanceUsed, query }: { onInstanceUsed?: (instance: string) => void; query?: string } = {},
): Promise<T> {
  const failures: string[] = [];

  for (const { name, endpoint } of overpassInstances(query)) {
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
