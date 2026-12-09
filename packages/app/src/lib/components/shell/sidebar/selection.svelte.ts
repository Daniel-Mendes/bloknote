import { SvelteSet } from "svelte/reactivity";

export function computeRangeSelection(orderedSlugs: string[], anchor: string | undefined, target: string): string[] {
  const targetIdx = orderedSlugs.indexOf(target);
  if (targetIdx === -1) return [target];
  const anchorIdx = anchor ? orderedSlugs.indexOf(anchor) : -1;
  if (anchorIdx === -1) return [target];
  const start = Math.min(anchorIdx, targetIdx);
  const end = Math.max(anchorIdx, targetIdx);
  return orderedSlugs.slice(start, end + 1);
}

export class SidebarSelection {
  readonly selected = new SvelteSet<string>();
  anchor = $state<string | undefined>(undefined);
  #getOrderedSlugs: () => string[];

  constructor(getOrderedSlugs: () => string[]) {
    this.#getOrderedSlugs = getOrderedSlugs;
  }

  get size(): number {
    return this.selected.size;
  }

  get slugs(): string[] {
    return [...this.selected];
  }

  has(slug: string): boolean {
    return this.selected.has(slug);
  }

  setAnchor(slug: string | undefined) {
    this.anchor = slug;
  }

  /**
   * Selecting a parent brings its children with it (issue #442): the children of a selected slug
   * are unselected, and a slug whose ancestor is already selected is ignored.
   */
  #addWithDescendants(slug: string) {
    if ([...this.selected].some((s) => slug.startsWith(`${s}/`))) return;
    for (const d of [...this.selected]) {
      if (d.startsWith(`${slug}/`)) this.selected.delete(d);
    }
    this.selected.add(slug);
  }

  toggle(slug: string) {
    if (this.selected.has(slug)) {
      this.selected.delete(slug);
    } else {
      this.#addWithDescendants(slug);
    }
    this.anchor = slug;
  }

  selectRange(targetSlug: string) {
    const slugs = computeRangeSelection(this.#getOrderedSlugs(), this.anchor, targetSlug);
    for (const s of slugs) this.#addWithDescendants(s);
    if (this.anchor === undefined) this.anchor = targetSlug;
  }

  /** Batch add (the map lasso), applied parent-wins so mixed selections stay consistent (issue #442) */
  add(slugs: string[]) {
    // Shallowest first: a parent present in the same batch takes precedence over its children
    const ordered = [...slugs].sort((a, b) => a.split("/").length - b.split("/").length);
    for (const slug of ordered) this.#addWithDescendants(slug);
  }

  clear() {
    this.selected.clear();
  }
}

/** Shared app-wide, so non-sidebar surfaces (like the map lasso) select the same items */
let instance: SidebarSelection | undefined;

/** iOS-style edit mode (issue #465): tapping sidebar rows selects them for the bulk actions
 * (move to folder, delete…) instead of navigating, like the edit buttons of iOS lists. Shared
 * app-wide so the toggle button and the rows agree. */
export const sidebarEditMode = $state({ enabled: false });

export function setSidebarSelection(selection: SidebarSelection): SidebarSelection {
  instance = selection;
  return selection;
}

export function getSidebarSelection(): SidebarSelection | undefined {
  return instance;
}
