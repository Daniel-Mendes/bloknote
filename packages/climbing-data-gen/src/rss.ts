import type { OsmFeature } from "osm-api";

/** Site root used to build feed and item links */
export const SITE_BASE_URL = "https://ecstrema.github.io/bloknote";
/** OpenStreetMap website root, for element and contributor profile links */
export const OSM_BASE_URL = "https://www.openstreetmap.org";
/** Wikimedia Commons URLs for the wikimedia_commons tag: file pages and direct images */
export const COMMONS_WIKI_URL = "https://commons.wikimedia.org/wiki";
export const COMMONS_FILE_URL = "https://commons.wikimedia.org/wiki/Special:FilePath";
/** Items added or edited less than this many days ago are included in the feeds */
export const RSS_RECENT_DAYS = 30;
/** Maximum number of items in a single feed */
export const RSS_MAX_ITEMS = 100;
/** Maximum number of previous versions fetched at build time to describe changes (issue #222) */
export const RSS_CHANGES_FETCH_LIMIT = 100;
/** Delay between two previous-version fetches, to stay polite with the OSM API */
export const RSS_CHANGES_FETCH_DELAY_MS = 150;

/** A recently added or edited changeset post, ready to be rendered into the region feeds */
export interface RecentItem {
  /** Element last-edit timestamp, in ms since the epoch */
  timestamp: number;
  /** Pre-rendered RSS <item> XML */
  xml: string;
}

/** Escapes text for inclusion in an XML document */
export function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** Human-readable kind of a climbing feature, from its tags */
export function describeClimbingFeature(el: OsmFeature): string {
  const tags = el.tags ?? {};
  const climbingValues = (tags.climbing ?? "").split(";").map((v) => v.trim());
  if (climbingValues.some((v) => ["route", "route_bottom", "route_top", "route_start"].includes(v))) return "Route";
  if (climbingValues.includes("boulder") || climbingValues.includes("bouldering")) return "Boulder";
  if (climbingValues.includes("crag")) return "Crag";
  if (climbingValues.includes("area")) return "Area";
  if (tags.natural === "cliff") return "Cliff";
  if (tags.leisure === "sports_centre" || tags.leisure === "pitch") return "Gym";
  if (tags.sport === "climbing") return "Climbing feature";
  return "Climbing feature";
}

/** Whether the element is named and recent enough to be rendered into the feeds */
export function isRecentItem(el: OsmFeature, now: number = Date.now()): boolean {
  if (!el.tags?.name || !el.timestamp) return false;
  const timestamp = Date.parse(el.timestamp);
  return Number.isFinite(timestamp) && now - timestamp <= RSS_RECENT_DAYS * 24 * 60 * 60 * 1000;
}

/** Human-readable summary of the tag changes between two versions of an element */
export function describeTagChanges(previous: OsmFeature, el: OsmFeature): string | undefined {
  const before = (previous.tags ?? {}) as Record<string, string | undefined>;
  const after = (el.tags ?? {}) as Record<string, string | undefined>;
  const changes: string[] = [];
  for (const key of [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()) {
    const from = before[key];
    const to = after[key];
    if (from === to) continue;
    // Typographic quotes: the whole description is escaped again, straight quotes would double-escape
    if (from === undefined) changes.push(`set ${key} to “${to}”`);
    else if (to === undefined) changes.push(`removed ${key}`);
    else changes.push(`changed ${key} from “${from}” to “${to}”`);
  }
  if (changes.length === 0) return undefined;
  const shown = changes.slice(0, 4).join(", ");
  return changes.length > 4 ? `${shown}, and ${changes.length - 4} more tags` : shown;
}

/** Human-readable summary of the geometry change between two versions of an element */
export function describeGeometryChange(previous: OsmFeature, el: OsmFeature): string | undefined {
  if (el.type === "node" && previous.type === "node") {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(el.lat - previous.lat);
    const dLon = toRad(el.lon - previous.lon);
    const meters =
      2 *
      6_371_000 *
      Math.asin(
        Math.sqrt(
          Math.sin(dLat / 2) ** 2 + Math.cos(toRad(previous.lat)) * Math.cos(toRad(el.lat)) * Math.sin(dLon / 2) ** 2,
        ),
      );
    return meters >= 0.1
      ? `moved ${meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`}`
      : undefined;
  }
  if (el.type === "way" && previous.type === "way") {
    return JSON.stringify(previous.nodes) === JSON.stringify(el.nodes) ? undefined : "node list changed";
  }
  if (el.type === "relation" && previous.type === "relation") {
    return JSON.stringify(previous.members) === JSON.stringify(el.members) ? undefined : "member list changed";
  }
  return undefined;
}

/** The change summary between two versions, without the wrapping paragraph (issues #222 and #281) */
export function describeChanges(previous: OsmFeature, el: OsmFeature): string | undefined {
  return describeTagChanges(previous, el) ?? describeGeometryChange(previous, el);
}

const GRADE_TAG_PREFIX = "climbing:grade:";

/** Percent-encodes a Commons file title for a URL, keeping the "File:" prefix raw */
function encodeCommonsTitle(file: string): string {
  const colon = file.indexOf(":");
  return colon === -1
    ? encodeURIComponent(file)
    : `${file.slice(0, colon + 1)}${encodeURIComponent(file.slice(colon + 1))}`;
}

/** File page and direct image URLs for each file listed in a wikimedia_commons tag (; separated) */
function commonsFiles(value: string | undefined): { page: string; image: string }[] {
  return (value ?? "")
    .split(";")
    .map((file) => file.trim())
    .filter(Boolean)
    .map((file) => ({
      page: `${COMMONS_WIKI_URL}/${encodeCommonsTitle(file)}`,
      image: `${COMMONS_FILE_URL}/${encodeCommonsTitle(file)}?width=480`,
    }));
}

/** A recently changed climbing feature grouped into its changeset post (issue #281) */
export interface ChangesetEntry {
  feature: OsmFeature;
  /** Slug of the subtree holding the element, relative to the world root */
  slug: string;
  /** Display names of every named level from the world root down to the element (issue #286) */
  path: string[];
  /** Summary of what changed since the previous version, when known (issue #222) */
  changes?: string;
}

/** At most this many elements are listed in one changeset post */
export const RSS_ELEMENTS_PER_POST = 15;
/** At most this many Commons photos are embedded in one changeset post */
export const RSS_IMAGES_PER_POST = 4;

/** Color of added elements in the post tree (issue #286) */
export const RSS_ADDED_COLOR = "#1a7f37";
/** Color of modified elements in the post tree (issue #286) */
export const RSS_MODIFIED_COLOR = "#8250df";

/** The kind counts of the created or modified entries, e.g. "2 routes, 1 crag and 3 boulders" */
function countedKinds(entries: ChangesetEntry[], created: boolean): string | undefined {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    if (((entry.feature.version ?? 1) === 1) !== created) continue;
    const kind = describeClimbingFeature(entry.feature);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  const parts = [...counts].map(([kind, n]) => `${n} ${kind.toLowerCase()}${n === 1 ? "" : "s"}`);
  if (parts.length === 0) return undefined;
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** Formats a timestamp like "December 12th, 2026" (issue #286) */
export function formatDay(timestamp: number): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const date = new Date(timestamp);
  const day = date.getUTCDate();
  const suffix =
    day % 10 === 1 && day !== 11 ? "st" : day % 10 === 2 && day !== 12 ? "nd" : day % 10 === 3 && day !== 13 ? "rd" : "th";
  return `${months[date.getUTCMonth()]} ${day}${suffix}, ${date.getUTCFullYear()}`;
}

/** "val-david-2" → "Val David 2", a fallback for area names missing from the paths */
function prettifySlugSegment(segment: string): string {
  return segment
    .split("-")
    .filter(Boolean)
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join(" ");
}

/** One node of the changeset post tree: an area of the region, optionally a changed element */
interface PostTreeNode {
  /** Last slug segment of the node */
  segment: string;
  /** Full slug of the node, relative to the world root */
  slug: string;
  /** Display name, from the element paths or prettified from the slug */
  name?: string;
  /** The changed element at this node, when it is part of the changeset */
  entry?: ChangesetEntry;
  children: Map<string, PostTreeNode>;
}

/**
 * Builds the tree of changed elements below `feedSlug` (issue #286): the slugs of the entries
 * define the hierarchy, and the display names of the intermediate (unmodified) areas come from
 * the element paths — the entries below them carry their names.
 */
function buildPostTree(entries: ChangesetEntry[], feedSlug: string): PostTreeNode {
  const root: PostTreeNode = { segment: "", slug: feedSlug, children: new Map() };
  const feedDepth = feedSlug ? feedSlug.split("/").length : 0;
  for (const entry of entries) {
    const relative =
      feedSlug === "" ? entry.slug : entry.slug.startsWith(`${feedSlug}/`) ? entry.slug.slice(feedSlug.length + 1) : "";
    let node = root;
    relative.split("/").forEach((segment, index) => {
      let child = node.children.get(segment);
      if (!child) {
        child = { segment, slug: node.slug ? `${node.slug}/${segment}` : segment, children: new Map() };
        node.children.set(segment, child);
      }
      child.name ??= entry.path[feedDepth + index] ?? prettifySlugSegment(segment);
      node = child;
    });
    node.entry = entry;
    node.name = entry.feature.tags?.name ?? node.name;
  }
  return root;
}

/** A clickable link to the Bloknote page of a tree node */
function nodeLink(node: PostTreeNode): string {
  return `<a href="${escapeXml(`${SITE_BASE_URL}/world/${node.slug}`)}">${escapeXml(node.name ?? prettifySlugSegment(node.segment))}</a>`;
}
/** The details of one changed element, as a plain list (issue #390): the details element is poorly
 * supported by RSS readers, so the kind, grade and tag changes are listed instead */
function entryDetails(entry: ChangesetEntry): string {
  const tags = entry.feature.tags ?? {};
  const kind = describeClimbingFeature(entry.feature);
  const grade = Object.entries(tags).find(([key]) => key.startsWith(GRADE_TAG_PREFIX));
  const summary =
    entry.changes ??
    Object.keys(tags)
      .filter((key) => key !== "name")
      .sort()
      .map((key) => `${key}: ${(tags as Record<string, string | undefined>)[key]}`)
      .join(", ");
  const items = [`${kind}${grade ? ` graded ${grade[1]}` : ""}`, summary].filter(Boolean);
  return items.length > 0 ? `<ul>${items.map((item) => `<li>${escapeXml(item)}</li>`).join("")}</ul>` : "";
}

/** Renders one changed element: green "+Name" when added, violet "Name" when modified (issue #286) */
function renderEntry(node: PostTreeNode): string {
  const entry = node.entry!;
  const created = (entry.feature.version ?? 1) === 1;
  const color = created ? RSS_ADDED_COLOR : RSS_MODIFIED_COLOR;
  const link = `<a href="${escapeXml(`${SITE_BASE_URL}/world/${entry.slug}`)}">${escapeXml(entry.feature.tags?.name ?? "")}</a>`;
  return `<span style="color:${color}">${created ? "+" : ""}${link}</span> ${entryDetails(entry)}`;
}

/** Renders one node of the post tree: unmodified areas are compacted on a single line (issue #286) */
function renderPostNode(node: PostTreeNode): string {
  const chain: string[] = [];
  let current = node;
  while (!current.entry && current.children.size === 1) {
    chain.push(nodeLink(current));
    current = [...current.children.values()][0]!;
  }
  const label = current.entry ? renderEntry(current) : nodeLink(current);
  let html = `<li>${[...chain, label].join(" &gt; ")}`;
  if (current.children.size > 0) {
    html += `<ul>${[...current.children.values()].map(renderPostNode).join("")}</ul>`;
  }
  return `${html}</li>`;
}

/**
 * Renders one RSS <item> per OpenStreetMap changeset (issue #281) as a verbose hierarchical tree
 * (issue #286): the intro credits the contributor with a link to their OSM profile, counts the
 * created and modified features and links the subscribed region; the tree shows the changed
 * elements nested under their areas — unmodified areas are compacted on a single line, added
 * elements are green with a "+", modified ones violet, and every element carries collapsed
 * details with its kind, grade and tag changes. Deletions cannot be shown: deleted elements are
 * absent from the dataset the feeds are built from. Only the elements inside `feedSlug` are
 * listed, and all paths start at the subscribed region. Entries must already be filtered by
 * isRecentItem.
 */
export function changesetItemXml(
  changesetId: number | undefined,
  entries: ChangesetEntry[],
  now: number = Date.now(),
  feedSlug = "",
  feedName?: string,
): RecentItem | undefined {
  // Slugs are relative to the world root, but callers may pass "world/"-prefixed ones: normalize.
  // Only the elements inside the feed region are listed (issue #286)
  const clean = (slug: string) => slug.replace(/^world\//, "");
  const feed = clean(feedSlug);
  const normalized = entries
    .filter((entry) => feed === "" || clean(entry.slug) === feed || clean(entry.slug).startsWith(`${feed}/`))
    .map((entry) => ({ ...entry, slug: clean(entry.slug) }));
  if (normalized.length === 0) return undefined;
  const timestamp = Math.max(...normalized.map((entry) => Date.parse(entry.feature.timestamp!)));
  if (!Number.isFinite(timestamp) || now - timestamp > RSS_RECENT_DAYS * 24 * 60 * 60 * 1000) return undefined;
  const user = normalized.map((entry) => entry.feature.user).find(Boolean);
  const author = user ?? "An anonymous editor";
  const first = normalized[0]!.feature;
  const guid = changesetId ? `osm-changeset-${changesetId}` : `osm-${first.type}-${first.id}-v${first.version ?? 0}`;
  const link = changesetId ? `${OSM_BASE_URL}/changeset/${changesetId}` : `${OSM_BASE_URL}/${first.type}/${first.id}`;
  const created = countedKinds(normalized, true);
  const updated = countedKinds(normalized, false);
  const actions = [created && `created ${created}`, updated && `modified ${updated}`].filter(Boolean) as string[];
  const region = feedName ?? (feed ? prettifySlugSegment(feed.split("/").pop()!) : "worldwide climbing");
  const title = `${author} ${actions.join(" and ")} in ${region}`;

  const shown = normalized.slice(0, RSS_ELEMENTS_PER_POST);
  const profileLink = user
    ? `<a href="${escapeXml(`${OSM_BASE_URL}/user/${encodeURIComponent(user)}`)}">${escapeXml(author)}</a>`
    : escapeXml(author);
  const paragraphs: string[] = [];
  paragraphs.push(
    `<p>${profileLink} ${escapeXml(actions.join(" and "))} in <a href="${escapeXml(`${SITE_BASE_URL}/world/${feed}`)}">${escapeXml(region)}</a> on ${escapeXml(formatDay(timestamp))}.</p>`,
  );
  const tree = buildPostTree(shown, feed);
  paragraphs.push(`<ul>${[...tree.children.values()].map(renderPostNode).join("")}</ul>`);
  if (normalized.length > shown.length) {
    paragraphs.push(`<p>${escapeXml(`and ${normalized.length - shown.length} more elements`)}</p>`);
  }
  const images = new Map<string, { page: string; image: string; name: string }>();
  for (const entry of normalized) {
    for (const file of commonsFiles(entry.feature.tags?.wikimedia_commons)) {
      images.set(file.image, { ...file, name: entry.feature.tags?.name ?? "climbing feature" });
    }
  }
  for (const { page, image, name } of [...images.values()].slice(0, RSS_IMAGES_PER_POST)) {
    paragraphs.push(
      `<p><a href="${escapeXml(page)}"><img src="${escapeXml(image)}" alt="${escapeXml(`Photo of ${name}`)}" width="480"/></a></p>`,
    );
  }
  paragraphs.push(
    `<p><a href="${escapeXml(link)}">${changesetId ? "See this changeset on OSM" : "Details on OpenStreetMap"}</a></p>`,
  );

  const xml =
    `    <item>\n` +
    `      <title>${escapeXml(title)}</title>\n` +
    `      <link>${escapeXml(link)}</link>\n` +
    `      <guid isPermaLink="false">${escapeXml(guid)}</guid>\n` +
    `      <pubDate>${new Date(timestamp).toUTCString()}</pubDate>\n` +
    `      <description>${escapeXml(paragraphs.join(""))}</description>\n` +
    `    </item>`;
  return { timestamp, xml };
}

/** Renders a complete RSS 2.0 document for a region feed */
export function renderRssFeed(options: { title: string; slug: string; items: RecentItem[] }): string {
  const cleanSlug = options.slug.replace(/^world\//, "");
  const link = `${SITE_BASE_URL}/world/${cleanSlug}`;
  const lastBuildDate = options.items[0]?.timestamp ?? Date.now();
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0">\n` +
    `  <channel>\n` +
    `    <title>${escapeXml(options.title)}</title>\n` +
    `    <link>${escapeXml(link)}</link>\n` +
    `    <description>${escapeXml(`Recently added or edited climbing routes and crags in ${options.title}, from OpenStreetMap data`)}</description>\n` +
    `    <lastBuildDate>${new Date(lastBuildDate).toUTCString()}</lastBuildDate>\n` +
    `    <generator>bloknote climbing-data-gen</generator>\n` +
    `    <ttl>1440</ttl>\n` +
    options.items.map((item) => item.xml).join("\n") +
    (options.items.length > 0 ? "\n" : "") +
    `  </channel>\n` +
    `</rss>\n`
  );
}
