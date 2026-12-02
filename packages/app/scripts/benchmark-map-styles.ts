import { performance } from "node:perf_hooks";

const STYLES = {
  openfreemap: "https://tiles.openfreemap.org/styles/liberty",
  maptoolkit: "https://styles.maptoolkit.org/hiking.json",
} as const;
const ROUNDS = 5;
const VIEW = { zoom: 11, lat: 46.45, lon: 6.9 };

type Style = {
  sprite?: string | { url: string }[];
  glyphs?: string;
  sources: Record<string, { url?: string; tiles?: string[]; minzoom?: number; maxzoom?: number }>;
  layers: { layout?: Record<string, unknown> }[];
};

async function request(url: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  const body = await response.arrayBuffer();
  return {
    body,
    bytes: Number(response.headers.get("content-length")) || body.byteLength,
  };
}

function fillTile(template: string, minzoom?: number, maxzoom?: number) {
  const zoom = Math.max(minzoom ?? 0, Math.min(maxzoom ?? VIEW.zoom, VIEW.zoom));
  const n = 2 ** zoom;
  const radians = (VIEW.lat * Math.PI) / 180;
  const x = Math.floor(((VIEW.lon + 180) / 360) * n);
  const y = Math.floor(((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * n);
  return template
    .replaceAll("{z}", String(zoom))
    .replaceAll("{x}", String(x))
    .replaceAll("{y}", String(y));
}

function fontStack(style: Style) {
  const findFont = (value: unknown): string | undefined => {
    if (typeof value === "string") return value;
    if (!Array.isArray(value)) return undefined;
    if (value[0] === "literal" && Array.isArray(value[1]) && typeof value[1][0] === "string") {
      return value[1][0];
    }
    if (value.length === 1 && typeof value[0] === "string") return value[0];
    for (const item of value) {
      const font = findFont(item);
      if (font && font !== "case" && font !== "match") return font;
    }
  };
  for (const layer of style.layers) {
    const font = findFont(layer.layout?.["text-font"]);
    if (font) return font;
  }
  return "Open Sans Regular";
}

async function benchmark(name: string, baseUrl: string, round: number) {
  const started = performance.now();
  const urls = [`${baseUrl}${baseUrl.includes("?") ? "&" : "?"}bloknote-benchmark=${round}`];
  const absolute = (url: string) =>
    new URL(url, baseUrl).href.replaceAll("%7B", "{").replaceAll("%7D", "}");
  let bytes = 0;
  const styleResponse = await request(urls[0]!);
  bytes += styleResponse.bytes;
  const style = JSON.parse(new TextDecoder().decode(styleResponse.body)) as Style;

  const sprites =
    typeof style.sprite === "string" ? [style.sprite] : (style.sprite?.map(({ url }) => url) ?? []);
  for (const sprite of sprites) urls.push(`${absolute(sprite)}.json`, `${absolute(sprite)}.png`);
  if (style.glyphs) {
    urls.push(
      absolute(
        style.glyphs.replace("{fontstack}", encodeURIComponent(fontStack(style))).replace("{range}", "0-255"),
      ),
    );
  }

  const tileTemplates: { url: string; minzoom?: number; maxzoom?: number }[] = [];
  const tileJsonUrls = new Set<string>();
  for (const source of Object.values(style.sources)) {
    if (source.tiles?.[0]) {
      tileTemplates.push({
        url: absolute(source.tiles[0]),
        minzoom: source.minzoom,
        maxzoom: source.maxzoom,
      });
    }
    if (!source.url) continue;
    const tileJsonUrl = absolute(source.url);
    tileJsonUrls.add(tileJsonUrl);
    urls.push(tileJsonUrl);
  }

  const resourceUrls = [...new Set(urls.slice(1))];
  for (const url of resourceUrls) {
    const response = await request(url);
    bytes += response.bytes;
    if (tileJsonUrls.has(url)) {
      const tileJson = JSON.parse(new TextDecoder().decode(response.body)) as {
        tiles?: string[];
        minzoom?: number;
        maxzoom?: number;
      };
      if (tileJson.tiles?.[0]) {
        tileTemplates.push({ url: tileJson.tiles[0], minzoom: tileJson.minzoom, maxzoom: tileJson.maxzoom });
      }
    }
  }

  const tileUrls = [...new Map(tileTemplates.map((tile) => [tile.url, tile])).values()].map((tile) =>
    fillTile(tile.url, tile.minzoom, tile.maxzoom),
  );
  for (const url of tileUrls) {
    const response = await request(url);
    bytes += response.bytes;
  }

  return {
    name,
    round,
    ms: Math.round(performance.now() - started),
    requests: 1 + resourceUrls.length + tileUrls.length,
    kb: Math.round(bytes / 102.4) / 10,
    layers: style.layers.length,
    sources: Object.keys(style.sources).length,
  };
}

const results = [];
for (let round = 1; round <= ROUNDS; round++) {
  for (const [name, url] of Object.entries(STYLES)) results.push(await benchmark(name, url, round));
}

const summary = Object.keys(STYLES).map((name) => {
  const samples = results.filter((result) => result.name === name);
  const times = samples.map((result) => result.ms).sort((a, b) => a - b);
  return {
    name,
    medianMs: times[Math.floor(times.length / 2)],
    runsMs: samples.map((result) => result.ms),
    medianRequests: samples[Math.floor(samples.length / 2)]!.requests,
    medianKB: samples[Math.floor(samples.length / 2)]!.kb,
    layers: samples[0]!.layers,
    sources: samples[0]!.sources,
  };
});

console.table(summary);
console.log(`Viewport tile: z${VIEW.zoom} ${VIEW.lat},${VIEW.lon}`);
console.log("Times include the style plus referenced sprite, glyph, TileJSON, and one tile per source.");
